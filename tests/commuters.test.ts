import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { StationFlow } from '../src/components/station/commuter-model.ts';
import { Commuters } from '../src/components/station/commuters.ts';

test('switching the station policy reroutes the current queue and preserves riders', () => {
  const flow = new StationFlow();
  const { sim } = flow;
  const ids = () => sim.queues.flat().map(p => p.id).sort((a, b) => a - b);
  const waiting = ids();
  const focus = flow.featured;
  assert.ok(sim.waiting > 0 && sim.aboard > 0);
  assert.ok(sim.lanes[1].some(p => p.walking));
  flow.setPolicy('stand');
  assert.deepEqual(ids(), waiting);
  assert.equal(flow.featured, focus);
  assert.ok(sim.lanes.flat().every(p => !p.walking));
  flow.setPolicy('split');
  assert.deepEqual(ids(), waiting);
  assert.ok(sim.queues[0].every(p => !p.wantsWalk));
  assert.ok(sim.queues[1].every(p => p.wantsWalk));
});

test('the model keeps moving through multiple batches without losing the highlighted person', () => {
  const flow = new StationFlow();
  for (const policy of ['split', 'stand', 'split'] as const) {
    const before = flow.exited;
    flow.setPolicy(policy);
    for (let i = 0; i < 1200; i++) {
      flow.advance(.05);
      assert.ok(flow.people.has(flow.featured));
      assert.ok(flow.sim.waiting <= 18);
      for (const p of flow.people.values()) {
        assert.ok(flow.worldX(p) > -11.7 && flow.worldX(p) < 10);
        assert.ok(Math.abs(p.z) < 2.6);
      }
    }
    assert.ok(flow.exited > before);
  }
});

test('the instanced crowd follows the belt clock and releases its meshes on navigation', () => {
  const scene = new Scene();
  const crowd = new Commuters(scene);
  const start = crowd.travel;
  assert.ok(crowd.focus);
  crowd.advance(.8);
  assert.ok(Math.abs(crowd.travel - start - 1 / 25) < 1e-7);
  assert.ok(scene.children.length > 0);
  crowd.dispose();
  assert.equal(scene.children.length, 0);
});
