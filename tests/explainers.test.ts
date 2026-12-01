import test from 'node:test';
import assert from 'node:assert/strict';
import { routeExample, illustrativeLoads, supportedStep } from '../src/lib/escalator/explainers.ts';

test('the road UE permits no beneficial unilateral switch; the SO minimises combined time', () => {
  const ue = routeExample(false), so = routeExample(true);
  assert.equal(ue.timeA, ue.timeB);
  assert.ok((ue.a + 1) / 20 >= ue.timeB);
  assert.ok(so.timeB > (so.a + 1) / 20);
  for (let a = 0; a <= 100; a++) assert.ok(a * a / 20 + (100 - a) * 4 >= so.total);
  assert.equal(ue.total, 400);
  assert.equal(so.total, 320);
});

test('step supports conserve vertical force and moment, including mirrored loading', () => {
  for (const loads of [[], [{ x: .25, force: 700 }], [{ x: .25, force: 700 }, { x: .75, force: 900 }]]) {
    const beam = supportedStep(loads);
    assert.ok(Math.abs(beam.left + beam.right - loads.reduce((s, p) => s + p.force, 0)) < 1e-8);
    assert.ok(Math.abs(beam.right - loads.reduce((s, p) => s + p.force * p.x, 0)) < 1e-8);
    assert.ok(Math.abs(beam.points.at(-1)!.moment) < 1e-8);
    const mirror = supportedStep(loads.map(p => ({ x: 1 - p.x, force: p.force })));
    assert.ok(Math.abs(mirror.left - beam.right) < 1e-8);
    assert.ok(Math.abs(mirror.maximum - beam.maximum) < 1e-8);
  }
});

test('balanced standing doubles passenger load and increases bending; walking cycle has the stated bounds', () => {
  const one = supportedStep(illustrativeLoads('one', 0));
  const two = supportedStep(illustrativeLoads('stand', 0));
  assert.equal(two.left, two.right);
  assert.equal(two.total, one.total * 2);
  assert.ok(two.maximum > one.maximum);
  assert.ok(Math.abs(illustrativeLoads('walk', .25)[1].force / (70 * 9.81) - 1.3) < 1e-8);
  assert.ok(Math.abs(illustrativeLoads('walk', .75)[1].force / (70 * 9.81) - .7) < 1e-8);
  let total = 0;
  for (let i = 0; i < 100; i++) total += illustrativeLoads('walk', i / 100)[1].force;
  assert.ok(Math.abs(total / 100 - 70 * 9.81) < 1e-8);
});
