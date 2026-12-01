import test from 'node:test';
import assert from 'node:assert/strict';
import { Escalator, DEFAULTS } from '../src/lib/escalator/model.ts';
import type { Person } from '../src/lib/escalator/model.ts';
import { START, LANES, standingLane, moveEntrance } from '../src/lib/escalator/entrance.ts';
import type { Pedestrian } from '../src/lib/escalator/entrance.ts';

const person = (id: number, wantsWalk = false): Person => ({ id, wantsWalk, arrival: 0, mass: 75, speed: .5, gapFactor: 1, phase: 0 });
const agent = (x: number, z: number): Pedestrian => ({ x, z, routeLane: null, routeSide: Math.sign(z), committed: false });

test('the right standing queue can board even when the left queue head is not ready', () => {
  const sim = new Escalator(DEFAULTS, [person(0), person(1)], 'stand');
  sim.selectStandingLane = p => p.id;
  sim.canBoard = p => p.id === 1;
  for (let i = 0; i < 12; i++) sim.tick();
  assert.equal(sim.queues[0][0].id, 0);
  assert.equal(sim.lanes[1][0].id, 1);
  assert.equal(sim.queues[1].length, 0);
});

test('standing lane selection uses the back of the queue, without depending on moving escalator gaps', () => {
  assert.equal(standingLane([[], []], -.8), 0);
  assert.equal(standingLane([[], []], .8), 1);
  assert.equal(standingLane([[person(0), person(1), person(2)], []], -.5), 1);
});

test('two aligned standing queues stay in their lanes and preserve their order', () => {
  const queues = [[person(0), person(2), person(4)], [person(1), person(3), person(5)]];
  const agents = new Map<number, Pedestrian>();
  queues.forEach((q, lane) => q.forEach((p, i) => agents.set(p.id, agent(START - 1 - i * .6, LANES[lane]))));
  for (let tick = 0; tick < 150; tick++) {
    const motions = moveEntrance('stand', queues, agents, .05);
    assert.ok(motions.every(m => !m.crossing && !m.yielding));
    queues.forEach((q, lane) => q.forEach((p, i) => {
      assert.equal(agents.get(p.id)!.z, LANES[lane]);
      if (i) assert.ok(agents.get(q[i - 1].id)!.x - agents.get(p.id)!.x >= .48 - 1e-8);
    }));
  }
  queues.forEach(q => assert.ok(Math.abs(agents.get(q[0].id)!.x - (START - .23)) < .05));
});

test('a late crosser makes the standing line yield near the entrance', () => {
  const queues = [[person(0), person(1)], [person(2, true)]];
  const agents = new Map([[0, agent(START - .23, -.51)], [1, agent(START - 1.9, -.51)], [2, agent(START - 1.65, -.75)]]);
  const movement = moveEntrance('split', queues, agents, .05);
  assert.equal(movement.find(m => m.id === 2)!.crossing, true);
  assert.equal(movement.find(m => m.id === 1)!.yielding, true);
});

test('a walker finishes sorting once and then reaches the walking entrance', () => {
  const queues = [[], [person(2, true)]];
  const agents = new Map([[2, agent(START - 1.7, -.8)]]);
  let crossed = false;
  for (let i = 0; i < 150; i++) {
    const movement = moveEntrance('split', queues, agents, .05);
    crossed ||= movement[0].crossing;
  }
  assert.equal(crossed, true);
  assert.equal(agents.get(2)!.committed, true);
  assert.ok(Math.hypot(agents.get(2)!.x - (START - .23), agents.get(2)!.z - LANES[1]) < .1);
});

test('a right-side stander crossing left makes the walking line yield', () => {
  const queues = [[person(2)], [person(0, true), person(1, true)]];
  const agents = new Map([[0, agent(START - .23, .51)], [1, agent(START - 1.9, .51)], [2, agent(START - 1.65, .75)]]);
  const movement = moveEntrance('split', queues, agents, .05);
  assert.equal(movement.find(m => m.id === 2)!.crossing, true);
  assert.equal(movement.find(m => m.id === 1)!.yielding, true);
});

test('opposing crossers can both finish sorting without deadlock', () => {
  const queues = [[person(10)], [person(11, true)]];
  const agents = new Map([[10, agent(START - 1.65, .8)], [11, agent(START - 1.65, -.8)]]);
  for (let i = 0; i < 250; i++) moveEntrance('split', queues, agents, .05);
  for (const [lane, queue] of queues.entries()) {
    const pedestrian = agents.get(queue[0].id)!;
    assert.equal(pedestrian.committed, true);
    assert.ok(Math.hypot(pedestrian.x - (START - .23), pedestrian.z - LANES[lane]) < .1);
  }
});

test('unsorted standers and walkers retain their different arrival sides in the holding crowd', () => {
  const queues = [[person(0), person(1), person(2), person(3)], [person(4, true), person(5, true), person(6, true), person(7, true)]];
  const agents = new Map<number, Pedestrian>();
  for (const p of queues.flat()) agents.set(p.id, { ...agent(START - 3, p.id < 4 ? 1.2 : -1.2), entrySide: p.id < 4 ? 1 : -1 });
  for (let i = 0; i < 50; i++) moveEntrance('split', queues, agents, .05);
  assert.ok(agents.get(3)!.z > .5);
  assert.ok(agents.get(7)!.z < -.5);
});

test('ready standers can fill consecutive treads under either rule', () => {
  for (const policy of ['split', 'stand'] as const) {
    const crowd = [person(0), person(1), person(2)].map(p => ({ ...p, arrival: .8 }));
    const sim = new Escalator({ ...DEFAULTS, standGap: .4 }, crowd, policy);
    sim.canBoard = (_, lane) => lane === 0;
    while (sim.aboard < 3) sim.tick(.05);
    assert.deepEqual(sim.lanes[0].map(p => Number(p.boarded.toFixed(1))), [.8, 1.6, 2.4]);
  }
});

test('an interrupted entrance leaves empty treads without increasing standing spacing', () => {
  const crowd = [person(0), person(1)].map(p => ({ ...p, arrival: .8 }));
  const sim = new Escalator({ ...DEFAULTS, standGap: .4 }, crowd, 'split');
  sim.canBoard = p => p.id === 0 || sim.time >= 3.2;
  while (sim.aboard < 2) sim.tick(.05);
  assert.deepEqual(sim.lanes[0].map(p => Number(p.boarded.toFixed(1))), [.8, 3.2]);
  assert.ok(Math.abs(sim.lanes[0][0].y - sim.lanes[0][1].y - 1.2) < 1e-7);
});

test('switching a packed standing lane to walking never drags riders backwards', () => {
  const crowd = [person(0, true), person(1, true), person(2, true)].map(p => ({ ...p, arrival: .8 }));
  const sim = new Escalator({ ...DEFAULTS, standGap: .4 }, crowd, 'stand');
  sim.selectStandingLane = () => 1;
  while (sim.aboard < 3) sim.tick(.05);
  const before = new Map(sim.lanes[1].map(r => [r.id, r.y]));
  sim.policy = 'split';
  sim.lanes[1].forEach(r => { r.walking = true; });
  sim.tick(.05);
  for (const rider of sim.lanes[1]) assert.ok(rider.y >= before.get(rider.id)! + sim.config.beltSpeed * .05 - 1e-8);
});
