/** Educational model. Distances are along the escalator; force calculations
 * use a separate, horizontal, simply supported teaching beam for each step. */
export type Policy = "split" | "stand";
export interface Config {
  count: number; rate: number; walkFraction: number; length: number;
  beltSpeed: number; walkSpeed: number; standGap: number; walkGap: number;
  arrival: "steady" | "burst"; impact: number; thickness: number;
}
export const DEFAULTS: Config = {
  count: 120, rate: 70, walkFraction: .3, length: 18, beltSpeed: .5,
  walkSpeed: .5, standGap: .8, walkGap: 1.2, arrival: "burst",
  impact: .25, thickness: .02,
};
export const PITCH = .4; // Effective step pitch along travel, not surveyed geometry.
export const DT = .1;
export const SPAN = 1;
export const BREADTH = .35;
export const G = 9.81;
export interface Person {
  id: number; arrival: number; wantsWalk: boolean; mass: number;
  speed: number; gapFactor: number; phase: number;
}
export interface Rider extends Person {
  lane: number; y: number; boarded: number; walking: boolean;
  footPhase: number; relativeSpeed: number;
}
export interface Trip { id: number; wantsWalk: boolean; wait: number; ride: number; total: number; exit: number }
export interface Metrics { mean: number; p95: number; wait: number; clearance: number; walkers: number | null; standers: number | null }
export interface Finished { policy: Policy; metrics: Metrics; trips: Trip[]; history: [number, number][]; duration: number }

export function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let n = state;
    n = Math.imul(n ^ n >>> 15, n | 1);
    n ^= n + Math.imul(n ^ n >>> 7, n | 61);
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}
export function makeCrowd(config: Config, seed: number): Person[] {
  const arrivals = random(seed ^ 0x935e), attributes = random(seed ^ 0x7bc3);
  let time = 0;
  // Both patterns have the selected expected arrival rate over a full cycle.
  // Burst: groups of 30, spread over 8 s, with a rate-dependent interval.
  const batch = Math.min(30, config.count);
  const interval = batch / config.rate * 60;
  return Array.from({ length: config.count }, (_, id) => {
    if (config.arrival === "steady") time += -Math.log(Math.max(1e-8, 1 - arrivals())) * 60 / config.rate;
    else time = Math.floor(id / batch) * interval + (id % batch) / batch * Math.min(8, interval);
    const willingness = attributes();
    return {
      id, arrival: time, wantsWalk: willingness < config.walkFraction,
      mass: 45 + 75 * (attributes() + attributes()) / 2,
      speed: config.walkSpeed * (.7 + .6 * attributes()),
      gapFactor: .9 + .2 * attributes(), phase: attributes() * Math.PI * 2,
    };
  });
}
export class Escalator {
  config: Config; policy: Policy; crowd: Person[];
  time = 0; next = 0; gate = -1; tieLane = 0;
  queues: Person[][] = [[], []]; lanes: Rider[][] = [[], []];
  trips: Trip[] = []; history: [number, number][] = [[0, 0]];
  // Optional spatial gate: the 3D crowd must physically reach the entrance.
  canBoard?: (person: Person, lane: number) => boolean;
  // The spatial scene can commit standers to two stable entrance queues.
  // Without a selector, retain the pooled queue used by the analytical model.
  selectStandingLane?: (person: Person) => number;
  constructor(config: Config, crowd: Person[], policy: Policy) {
    this.config = { ...config }; this.crowd = crowd; this.policy = policy;
  }
  get waiting() { return this.queues[0].length + this.queues[1].length; }
  get aboard() { return this.lanes[0].length + this.lanes[1].length; }
  get done() { return this.trips.length === this.crowd.length; }
  gap(person: Person, walking: boolean) {
    return Math.max(PITCH, (walking ? this.config.walkGap : this.config.standGap) * person.gapFactor);
  }
  tick(dt = DT) {
    if (this.done) return;
    const previous = this.time;
    this.time = Math.round((this.time + dt) * 1e9) / 1e9;
    for (let lane = 0; lane < 2; lane++) {
      let ahead: Rider | undefined;
      const remaining: Rider[] = [];
      for (const rider of this.lanes[lane]) {
        const before = rider.y;
        const free = before + (this.config.beltSpeed + (rider.walking ? rider.speed : 0)) * dt;
        // A newly selected walking rule cannot pull densely packed riders
        // backwards. They keep moving with the tread until room to walk opens.
        const carried = before + this.config.beltSpeed * dt;
        rider.y = Math.max(carried, ahead ? Math.min(free, ahead.y - this.gap(rider, rider.walking)) : free);
        rider.relativeSpeed = Math.max(0, (rider.y - before) / dt - this.config.beltSpeed);
        rider.footPhase += rider.relativeSpeed / PITCH * Math.PI * 2 * dt;
        if (rider.y >= this.config.length) {
          const exit = previous + dt * (this.config.length - before) / (rider.y - before);
          this.trips.push({ id: rider.id, wantsWalk: rider.wantsWalk,
            wait: rider.boarded - rider.arrival, ride: exit - rider.boarded,
            total: exit - rider.arrival, exit });
        } else { remaining.push(rider); ahead = rider; }
      }
      this.lanes[lane] = remaining;
    }
    while (this.next < this.crowd.length && this.crowd[this.next].arrival <= this.time + 1e-8) {
      const person = this.crowd[this.next++];
      const lane = this.policy === "split" ? (person.wantsWalk ? 1 : 0) : this.selectStandingLane?.(person) ?? 0;
      this.queues[lane].push(person);
    }
    const gate = Math.floor((this.time * this.config.beltSpeed + 1e-8) / PITCH);
    if (gate !== this.gate) {
      this.gate = gate;
      for (let offset = 0; offset < 2; offset++) {
        const lane = (this.tieLane + offset) % 2;
        const queue = this.queues[this.policy === "stand" && !this.selectStandingLane ? 0 : lane];
        const person = queue[0];
        if (!person) continue;
        const walking = this.policy === "split" && lane === 1;
        if (this.canBoard && !this.canBoard(person, lane)) continue;
        const rear = this.lanes[lane].at(-1);
        if (rear && rear.y < this.gap(person, walking) - 1e-8) continue;
        queue.shift();
        this.lanes[lane].push({ ...person, lane, y: 0, boarded: this.time,
          walking, footPhase: person.phase, relativeSpeed: 0 });
      }
      this.tieLane = 1 - this.tieLane;
    }
    if (Math.floor(this.time) > Math.floor(previous)) this.history.push([this.time, this.waiting]);
  }
  finish(): Finished {
    // Bounds cover all exposed controls. Never silently omit waiting passengers.
    while (!this.done && this.time < 10000) this.tick();
    if (!this.done) throw new Error("This crowd did not clear within the model limit.");
    if (this.history.at(-1)?.[1] !== 0) this.history.push([this.time, 0]);
    return { policy: this.policy, metrics: summarise(this.trips, this.crowd),
      trips: this.trips, history: this.history, duration: this.time };
  }
}
const mean = (values: number[]) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
export function summarise(trips: Trip[], crowd: Person[]): Metrics {
  const times = trips.map(t => t.total).sort((a, b) => a - b);
  const walkers = trips.filter(t => t.wantsWalk), standers = trips.filter(t => !t.wantsWalk);
  return { mean: mean(times), p95: times[Math.max(0, Math.ceil(times.length * .95) - 1)] ?? 0,
    wait: mean(trips.map(t => t.wait)),
    clearance: trips.length ? Math.max(...trips.map(t => t.exit)) - Math.max(...crowd.map(p => p.arrival)) : 0,
    walkers: walkers.length ? mean(walkers.map(t => t.total)) : null,
    standers: standers.length ? mean(standers.map(t => t.total)) : null };
}

export interface Load { force: number; x: number }
export interface Beam { left: number; right: number; moment: number; stress: number; diagram: [number, number][] }
/** Uniform self-weight plus point loads; exact maximum between load breakpoints.
 * Hypothetical solid aluminium strip, not the ribbed geometry of a real step. */
export function beam(loads: Load[], thickness: number, span = SPAN): Beam {
  const self = 2700 * span * BREADTH * thickness * G;
  const left = self / 2 + loads.reduce((v, l) => v + l.force * (span - l.x) / span, 0);
  const right = self + loads.reduce((v, l) => v + l.force, 0) - left;
  const momentAt = (x: number) => left * x - self / span * x * x / 2
    - loads.reduce((v, l) => v + l.force * Math.max(0, x - l.x), 0);
  const breaks = [0, ...loads.map(l => l.x), span].sort((a, b) => a - b);
  const candidates = [...breaks];
  for (let i = 0; i < breaks.length - 1; i++) {
    const middle = (breaks[i] + breaks[i + 1]) / 2;
    const passed = loads.filter(l => l.x < middle).reduce((v, l) => v + l.force, 0);
    const stationary = (left - passed) / (self / span);
    if (stationary >= breaks[i] && stationary <= breaks[i + 1]) candidates.push(stationary);
  }
  const moment = Math.max(...candidates.map(x => Math.abs(momentAt(x))));
  return { left, right, moment, stress: moment / (BREADTH * thickness ** 2 / 6) / 1e6,
    diagram: Array.from({ length: 41 }, (_, i) => [i / 40 * span, momentAt(i / 40 * span)]) };
}
export function stepLoads(engine: Escalator): Map<number, Load[]> {
  const steps = new Map<number, Load[]>();
  const put = (step: number, load: Load) => steps.set(step, [...(steps.get(step) ?? []), load]);
  for (const rider of engine.lanes.flat()) {
    const relative = (rider.y - engine.config.beltSpeed * engine.time) / PITCH;
    const step = Math.floor(relative + 1e-7), x = rider.lane ? .75 : .25;
    const moving = rider.walking && rider.relativeSpeed > .02;
    const force = rider.mass * G * (moving ? 1 + engine.config.impact * Math.sin(rider.footPhase) : 1);
    const transfer = moving ? (1 - Math.cos(rider.footPhase)) / 2 : 0;
    put(step, { force: force * (1 - transfer), x });
    if (transfer) put(step + 1, { force: force * transfer, x });
  }
  return steps;
}
export function currentForces(engine: Escalator) {
  let left = 0, right = 0, stress = 0;
  for (const loads of stepLoads(engine).values()) {
    const result = beam(loads, engine.config.thickness);
    stress = Math.max(stress, result.stress);
    // Passenger reactions only; self-weight cancels from left-right imbalance.
    for (const l of loads) { left += l.force * (1 - l.x); right += l.force * l.x; }
  }
  return { left, right, stress, imbalance: left + right ? Math.abs(left - right) / (left + right) * 100 : 0 };
}
