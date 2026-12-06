import type { Person, Policy } from './model';

export const START = -4.8;
export const LANES = [-.51, .51];
export const QUEUE_PITCH = .59;
const SORT_X = START - 1.65;
export interface Pedestrian {
  x: number; z: number;
  entrySide?: number;
  sorting?: boolean;
  routeLane: number | null; routeSide: number; committed: boolean;
}
export interface Motion { id: number; vx: number; vz: number; crossing: boolean; yielding: boolean }

/** Decide once, at the back of a line. Never chase whichever mouth is free. */
export function standingLane(queues: Person[][], z: number) {
  const cost = LANES.map((lane, i) => queues[i].length * QUEUE_PITCH + Math.abs(z - lane) * 1.35);
  return cost[0] === cost[1] ? (z < 0 ? 0 : 1) : cost[0] < cost[1] ? 0 : 1;
}

/** Positions, paths and right-of-way only; boarding is still handled by the
 * escalator engine. Shared approach + late sorting create actual interactions. */
export function moveEntrance(policy: Policy, queues: Person[][], agents: Map<number, Pedestrian>, dt: number): Motion[] {
  const people = queues.flat().sort((a, b) => a.arrival - b.arrival);
  const ranks = new Map<number, { lane: number; index: number }>();
  queues.forEach((queue, lane) => queue.forEach((p, index) => ranks.set(p.id, { lane, index })));
  const holding = people.filter(p => ranks.get(p.id)!.index >= 3);
  const slots = new Map<number, number>();
  const sideCounts = [0, 0];
  for (const person of holding) {
    const agent = agents.get(person.id)!;
    const side = (agent.entrySide ?? Math.sign(agent.z)) < 0 ? 0 : 1;
    slots.set(person.id, sideCounts[side]++);
  }
  const motions = people.map(person => {
    const agent = agents.get(person.id)!;
    const { lane, index } = ranks.get(person.id)!;
    let tx = START - .23 - index * QUEUE_PITCH, tz = LANES[lane];
    let crossing = false;
    if (policy === 'stand') {
      // Join from behind the tail, then follow this fixed lane forward.
      // The front of either queue can board independently of the other.
      if (Math.abs(agent.z - tz) > .09) tx -= .42;
      agent.routeLane = lane; agent.committed = true;
    } else if (index >= 3) {
      const slot = slots.get(person.id)!;
      // Keep the two incoming streams on their arrival sides, regardless of
      // walking preference. Both kinds of wrong-side arrival must sort late.
      const side = agent.entrySide ?? (Math.sign(agent.z) || 1);
      tx = START - 2.35 - Math.floor(slot / 3) * .46;
      tz = side * (.85 + slot % 3 * .38) + Math.sin(person.id * 13.3) * .06;
      agent.routeLane = null; agent.committed = false; agent.sorting = false;
    } else {
      if (agent.routeLane !== lane) {
        agent.routeLane = lane;
        agent.routeSide = agent.entrySide ?? (Math.sign(agent.z) || (person.id % 2 ? 1 : -1));
        agent.committed = agent.routeSide === Math.sign(LANES[lane]);
        agent.sorting = false;
      }
      if (!agent.committed) {
        // Keep approaching on the side they arrived from. The lane choice is
        // resolved near the entrance, so crossers intersect the standing line.
        if (!agent.sorting && agent.x < SORT_X - .08) { tx = SORT_X; tz = agent.routeSide * .78; }
        else {
          agent.sorting = true;
          // Slightly offset arcs let opposite crossers pass around each other
          // after yielding, rather than meet head-on on an identical path.
          tx = SORT_X + (lane === 0 ? -.16 : .26); tz = LANES[lane]; crossing = true;
          if (Math.abs(agent.z - tz) < .075) { agent.committed = true; crossing = false; }
        }
      }
    }
    const dx = tx - agent.x, dz = tz - agent.z, distance = Math.hypot(dx, dz);
    const pace = policy === 'split' && person.wantsWalk ? 1.3 : 1.08;
    const speed = distance > .025 ? Math.min(pace, distance * 4) : 0;
    return { id: person.id, vx: distance ? dx / distance * speed : 0,
      vz: distance ? dz / distance * speed : 0, crossing, yielding: false, lane, index };
  });

  // A person crossing the front of a queue interrupts forward movement. Predict
  // near collisions, let one person through, and release the other afterwards.
  if (policy === 'split') for (let i = 0; i < motions.length; i++) for (let j = i + 1; j < motions.length; j++) {
    const a = motions[i], b = motions[j];
    if (!a.crossing && !b.crossing) continue;
    const pa = agents.get(a.id)!, pb = agents.get(b.id)!;
    const dx = pa.x - pb.x, dz = pa.z - pb.z;
    if (Math.hypot(dx, dz) > 1.1) continue;
    const vx = a.vx - b.vx, vz = a.vz - b.vz;
    const closest = Math.max(0, Math.min(.7, -(dx * vx + dz * vz) / Math.max(.001, vx * vx + vz * vz)));
    if (Math.hypot(dx + closest * vx, dz + closest * vz) < .48) {
      const yielding = a.crossing && !b.crossing ? b : b.crossing && !a.crossing ? a : a.id > b.id ? a : b;
      yielding.yielding = true;
    }
  }

  const next = new Map<number, { x: number; z: number }>();
  for (const motion of motions) {
    const agent = agents.get(motion.id)!;
    let vx = motion.vx * (motion.yielding ? .025 : 1), vz = motion.vz * (motion.yielding ? .025 : 1);
    for (const other of people) {
      if (other.id === motion.id) continue;
      const neighbour = agents.get(other.id)!;
      const dx = agent.x - neighbour.x, dz = agent.z - neighbour.z, distance = Math.hypot(dx, dz);
      if (distance > .001 && distance < .4) {
        const push = (.4 - distance) * 5;
        vx += dx / distance * push;
        // Once standing queues are aligned, avoid lateral shuffling.
        if (policy === 'split' || Math.abs(agent.z - LANES[motion.lane]) > .08) vz += dz / distance * push;
      }
    }
    const magnitude = Math.hypot(vx, vz), limit = magnitude > 1.4 ? 1.4 / magnitude : 1;
    next.set(motion.id, { x: Math.min(START - .16, agent.x + vx * limit * dt), z: Math.max(-3.25, Math.min(3.25, agent.z + vz * limit * dt)) });
  }

  // Single-file following keeps each committed line ordered and prevents a
  // follower pushing the head sideways or stealing their place at the mouth.
  for (const [lane, queue] of queues.entries()) {
    let ahead: { x: number; z: number } | undefined;
    for (const person of queue) {
      const agent = agents.get(person.id)!, position = next.get(person.id)!;
      if (policy === 'stand' || agent.committed) {
        if (ahead && Math.abs(position.z - ahead.z) < .32) position.x = Math.min(position.x, ahead.x - .48);
        if (Math.abs(position.z - LANES[lane]) < .035) position.z = LANES[lane];
        ahead = position;
      }
    }
  }
  for (const motion of motions) {
    const agent = agents.get(motion.id)!, position = next.get(motion.id)!;
    motion.vx = (position.x - agent.x) / dt; motion.vz = (position.z - agent.z) / dt;
    agent.x = position.x; agent.z = position.z;
  }
  return motions;
}
