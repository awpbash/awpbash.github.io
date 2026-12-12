import { DEFAULTS, Escalator, makeCrowd, random } from '../../lib/escalator/model.ts';
import type { Person, Policy } from '../../lib/escalator/model.ts';
import { LANES, START, moveEntrance, standingLane } from '../../lib/escalator/entrance.ts';
import type { Pedestrian } from '../../lib/escalator/entrance.ts';

// The article and the miniature share coordinates up to a translation on
// the approach. Positions on board are measured along the moving belt.
const MOUTH = -3.85, TOP = 4.8;
const SHIFT = MOUTH - START;
const config = { ...DEFAULTS, length: 10, standGap: .7, walkGap: 1.15,
  rate: 69, walkFraction: .34, arrival: 'steady' as const, count: 48 };

export interface Commuter extends Pedestrian {
  height: number;
  yaw: number;
  phase: number;
  stride: number;
  leaving: boolean;
  size: number;
}

const arrivalZ = (id: number) => (random(827 * id + 17)() - .5) * 4.5;

function actor(person: Person): Commuter {
  const z = arrivalZ(person.id);
  return {
    x: -11.36 - SHIFT, z, height: 0, routeLane: null,
    entrySide: Math.sign(z), routeSide: Math.sign(z), committed: false,
    phase: person.phase, stride: 0, yaw: 0, leaving: false,
    size: .91 + random(person.id * 97)() * .18,
  };
}

function walk(p: Commuter, speed: number, dt: number) {
  p.phase += Math.min(1.35, speed) * dt * 8;
  p.stride += (Math.min(1, speed) - p.stride) * Math.min(1, dt * 12);
}

export class StationFlow {
  readonly people = new Map<number, Commuter>();
  readonly sim = new Escalator(config, [], 'split');
  featured = -1;
  exited = 0;
  private batch = 0;

  constructor() {
    const sim = this.sim;
    sim.selectStandingLane = p => standingLane(sim.queues, arrivalZ(p.id));
    sim.canBoard = (p, lane) => {
      const a = this.people.get(p.id);
      return !!a && Math.hypot(a.x - (START - .23), a.z - LANES[lane]) < .29;
    };
    for (let i = 0; i < 640; i++) this.tick(.05);
    this.chooseCommuter();
  }

  setPolicy(policy: Policy) {
    const { sim, people } = this;
    if (sim.policy === policy) return;
    sim.policy = policy;
    const waiting = sim.queues.flat().sort((a, b) => people.get(b.id)!.x - people.get(a.id)!.x);
    sim.queues = [[], []];
    for (const person of waiting) {
      const a = people.get(person.id)!;
      a.entrySide = Math.sign(a.z) || a.entrySide;
      a.routeLane = null;
      a.committed = false;
      const lane = policy === 'split' ? Number(person.wantsWalk) : standingLane(sim.queues, a.z);
      sim.queues[lane].push(person);
    }
    for (const rider of sim.lanes[1]) rider.walking = policy === 'split' && rider.wantsWalk;
  }

  // Follow someone near the entrance on the visible side until they leave.
  private chooseCommuter() {
    const { queues, lanes } = this.sim;
    this.featured = (queues[1][1] ?? queues[1][0] ?? lanes[1].at(-1) ??
      queues[0][0] ?? lanes[0].at(-1))?.id ?? -1;
  }

  private tick(dt: number) {
    const { sim, people } = this;
    // Batches keep the stream (and its memory use) bounded. On a full
    // platform arrivals wait outside the cutaway instead of piling up.
    if (sim.next === sim.crowd.length) {
      const offset = this.batch * config.count;
      let arrival = sim.time;
      sim.crowd = makeCrowd(config, 17 + this.batch++ * 3571);
      sim.next = 0;
      for (const [i, p] of sim.crowd.entries()) {
        p.id = offset + i;
        p.arrival = arrival += (.72 + random(p.id + 8721)() * .56) * 60 / config.rate;
      }
    }
    if (sim.waiting >= 18) {
      for (let i = sim.next; i < sim.crowd.length; i++) sim.crowd[i].arrival += dt;
    }
    const first = sim.next;
    sim.tick(dt);
    sim.history.length = 0;
    for (let i = first; i < sim.next; i++) {
      const p = sim.crowd[i];
      people.set(p.id, actor(p));
    }
    for (const { id, vx, vz } of moveEntrance(sim.policy, sim.queues, people, dt)) {
      const a = people.get(id)!;
      a.x = Math.max(a.x, -11.36 - SHIFT);
      const speed = Math.hypot(vx, vz);
      const facing = speed > .12 ? -Math.atan2(vz, vx) : 0;
      const delta = facing - a.yaw;
      a.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 8);
      walk(a, speed, dt);
    }
    for (const lane of sim.lanes) for (const rider of lane) {
      const a = people.get(rider.id)!;
      const u = rider.y / config.length;
      const board = Math.min(1, (sim.time - rider.boarded) * 4);
      a.x = START + (TOP - MOUTH) * u - .23 * (1 - board);
      a.height = .12 * board + 5.02 * u;
      a.z = LANES[rider.lane];
      a.yaw = 0;
      walk(a, rider.relativeSpeed * 1.55, dt);
    }
    for (const trip of sim.trips) {
      const a = people.get(trip.id)!;
      a.leaving = true;
      a.height = 5.1;
      this.exited++;
    }
    sim.trips.length = 0;
    for (const [id, a] of people) if (a.leaving) {
      a.x += dt * 1.2;
      a.z += (Math.sign(a.z) * (.55 + .28 * Math.sin(id)) - a.z) * dt;
      walk(a, 1.2, dt);
      if (a.x + SHIFT >= 9.66) people.delete(id);
    }
    if (!people.has(this.featured)) this.chooseCommuter();
  }

  worldX(a: Commuter) { return a.x + SHIFT; }

  advance(seconds: number) {
    const steps = Math.ceil(seconds / .05);
    for (let i = 0; i < steps; i++) this.tick(seconds / steps);
  }
}
