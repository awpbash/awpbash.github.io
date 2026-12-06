import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULTS, Escalator, makeCrowd, beam, stepLoads, G, BREADTH } from "../src/lib/escalator/model.ts";

test("same seed creates the same crowd and completed journeys", () => {
  const config = { ...DEFAULTS, count: 35 };
  const first = makeCrowd(config, 17), second = makeCrowd(config, 17);
  assert.deepEqual(first, second);
  assert.deepEqual(new Escalator(config, first, "split").finish(), new Escalator(config, second, "split").finish());
});
test("every passenger is conserved; same-lane spacing and belt motion hold", () => {
  for (const policy of ["split", "stand"] as const) {
    const config = { ...DEFAULTS, count: 120, rate: 160 };
    const sim = new Escalator(config, makeCrowd(config, 22), policy);
    while (!sim.done) {
      const before = new Map(sim.lanes.flat().map(r => [r.id, r.y]));
      sim.tick();
      assert.equal(sim.waiting + sim.aboard + sim.trips.length + config.count - sim.next, config.count);
      for (const lane of sim.lanes) for (let i = 0; i < lane.length; i++) {
        const rider = lane[i];
        if (i) assert.ok(lane[i - 1].y - rider.y >= sim.gap(rider, rider.walking) - 1e-7);
        if (before.has(rider.id)) assert.ok(rider.y >= before.get(rider.id)! + config.beltSpeed * .1 - 1e-7);
      }
    }
    assert.equal(new Set(sim.trips.map(t => t.id)).size, config.count);
    assert.ok(sim.trips.every(t => t.wait >= -1e-7 && t.total >= t.ride));
  }
});
test("lone stander's ride is length divided by belt speed", () => {
  const config = { ...DEFAULTS, count: 1, walkFraction: 0 };
  const trip = new Escalator(config, makeCrowd(config, 4), "stand").finish().trips[0];
  assert.ok(Math.abs(trip.ride - config.length / config.beltSpeed) < 1e-6);
});
test("a queued passenger cannot board before physically reaching the entrance", () => {
  const config = { ...DEFAULTS, count: 1, walkFraction: 0 };
  const sim = new Escalator(config, makeCrowd(config, 4), "stand");
  let atEntrance = false;
  sim.canBoard = () => atEntrance;
  for (let i = 0; i < 100; i++) sim.tick();
  assert.equal(sim.waiting, 1);
  assert.equal(sim.aboard, 0);
  atEntrance = true;
  for (let i = 0; i < 10; i++) sim.tick();
  assert.equal(sim.waiting, 0);
  assert.equal(sim.aboard, 1);
});
test("all-stander crowd clears sooner with two available standing lanes", () => {
  const config = { ...DEFAULTS, walkFraction: 0, rate: 180 };
  const crowd = makeCrowd(config, 1);
  assert.ok(new Escalator(config, crowd, "stand").finish().metrics.mean < new Escalator(config, crowd, "split").finish().metrics.mean);
});
test("centred load is balanced; mirroring swaps reactions and preserves bending", () => {
  const centred = beam([{ force: 700, x: .5 }], .02);
  assert.ok(Math.abs(centred.left - centred.right) < 1e-8);
  const left = beam([{ force: 700, x: .2 }, { force: 400, x: .6 }], .02);
  const right = beam([{ force: 700, x: .8 }, { force: 400, x: .4 }], .02);
  assert.ok(Math.abs(left.left - right.right) < 1e-8);
  assert.ok(Math.abs(left.moment - right.moment) < 1e-8);
  const selfWeight = 2700 * BREADTH * .02 * G;
  assert.ok(Math.abs(left.left + left.right - selfWeight - 1100) < 1e-8);
});
test("foot contact transfers preserve total standing passenger load", () => {
  const config = { ...DEFAULTS, count: 20, walkFraction: 0 };
  const sim = new Escalator(config, makeCrowd(config, 1), "stand");
  for (let i = 0; i < 150; i++) sim.tick();
  const total = [...stepLoads(sim).values()].flat().reduce((s, l) => s + l.force, 0);
  assert.ok(Math.abs(total - sim.lanes.flat().reduce((s, r) => s + r.mass * G, 0)) < 1e-7);
});
test("journey estimates are stable when timestep is halved", () => {
  const config = { ...DEFAULTS, count: 60 };
  const crowd = makeCrowd(config, 31);
  const coarse = new Escalator(config, crowd, "split"), fine = new Escalator(config, crowd, "split");
  coarse.finish(); while (!fine.done) fine.tick(.05);
  const a = coarse.trips.reduce((s, t) => s + t.total, 0) / config.count;
  const b = fine.trips.reduce((s, t) => s + t.total, 0) / config.count;
  assert.ok(Math.abs(a - b) < 1, `${a} versus ${b}`);
});
