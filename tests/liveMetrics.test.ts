import test from 'node:test';
import assert from 'node:assert/strict';
import { liveMetrics } from '../src/lib/escalator/liveMetrics.ts';
import type { Trip } from '../src/lib/escalator/model.ts';

function trip(id: number, entry: number, wait: number, ride: number): Trip {
  return { id, wantsWalk: false, wait, ride, total: wait + ride, exit: entry + wait + ride };
}

test('flow counts actual top departures in a rolling simulated-minute window', () => {
  const trips = [trip(0, 0, 40, 20), trip(1, 31, 10, 20), trip(2, 60, 10, 20), trip(3, 90, 10, 20), trip(4, 91, 10, 20)];
  const metrics = liveMetrics(trips, 120);
  assert.equal(metrics.flow, 3); // exits 61, 90, 120; exclude boundary 60 and future 121.
  assert.equal(metrics.windowSeconds, 60);
  assert.equal(metrics.settling, false);
});

test('a partial window is normalised by actual observation time, not wall-clock playback', () => {
  const metrics = liveMetrics([trip(0, 0, 0, 10), trip(1, 5, 10, 10)], 30);
  assert.equal(metrics.flow, 4); // two actual exits in 30 simulated seconds.
  assert.equal(metrics.journey, 15);
  assert.equal(metrics.beforeBoard, 5);
  assert.equal(metrics.ride, 10);
  assert.equal(metrics.settling, true);
});

test('settings changes exclude old-condition journeys from the time average', () => {
  const metrics = liveMetrics([trip(0, 80, 20, 20), trip(1, 105, 5, 20)], 140, 100);
  assert.equal(metrics.flow, 3); // actual outflow still includes people already riding.
  assert.equal(metrics.samples, 1);
  assert.equal(metrics.journey, 25);
  assert.equal(metrics.beforeBoard, 5);
  assert.equal(metrics.ride, 20);
});

test('empty and warming-up states distinguish no samples from zero flow', () => {
  const initial = liveMetrics([], 0);
  assert.equal(initial.flow, null);
  assert.equal(initial.journey, null);
  assert.equal(initial.samples, 0);
  assert.equal(liveMetrics([], 15).flow, 0);
  assert.equal(liveMetrics([], 80, 75).flow, null);
});

test('completed average decomposes into time before boarding plus ride time', () => {
  const metrics = liveMetrics([trip(0, 0, 14, 20), trip(1, 10, 30, 12), trip(2, 30, 4, 24)], 60);
  assert.equal(metrics.samples, 3);
  assert.ok(Math.abs(metrics.journey! - metrics.beforeBoard! - metrics.ride!) < 1e-8);
});
