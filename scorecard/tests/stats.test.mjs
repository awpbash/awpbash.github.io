import test from 'node:test';
import assert from 'node:assert/strict';
import { increment, snapshot, eventFor, summarize, shift } from '../lib/stats.mjs';
import history from '../history.json' with { type: 'json' };

test('fixed events are scoped to the intended products', () => {
  assert.equal(eventFor('https://example.org', 'detail'), null);
  assert.equal(eventFor('https://travel.junwei.ng', 'experiment'), null);
  assert.equal(eventFor('https://travel.junwei.ng', '/my/trip'), null);
  assert.deepEqual(eventFor('https://junwei.ng', 'experiment'), { product:'labs', detail:true });
});

test('published data excludes today and cannot include unknown fields', () => {
  const day = '2026-12-14';
  const event = eventFor('https://opends.junwei.ng', 'detail');
  const days = increment({ [day]: { ignored: true } }, day, event);
  increment(days, '2026-12-15', event);
  const data = snapshot(days, history, new Date('2026-12-15T01:01Z'));
  assert.equal(data.rows.at(-1).date, day);
  assert.equal(data.rows.at(-1).ignored, undefined);
  assert.deepEqual(data.rows.at(-1).opends, [1,1]);
  assert.deepEqual(data.rows.at(-2).opends, [0,0]);
  assert.equal(data.rows.at(-3).opends, null);
  assert.equal(shift('2027-01-01',-1),'2026-12-31');
});

test('summary counts active dates once and skips unmeasured days', () => {
  const rows = snapshot({}, history, new Date('2026-12-13T12:00Z')).rows.slice(-7);
  const stats = summarize(rows, ['portfolio', 'labs']);
  assert.equal(stats.views, 78);
  assert.equal(stats.active, 6);
  assert.equal(summarize(rows,['simmer']).days, 0);
  assert.throws(() => snapshot({'2026-12-14':{labs:[1,2]}},history,new Date('2026-12-15')));
});

test('Berlayar Rise has an independent launch date and accepts only anonymous categories from its own host', () => {
  const home = 'https://berlayer.junwei.ng';
  const view = eventFor(home, 'view');
  const flat = eventFor(home, 'detail');
  assert.deepEqual(view, { product:'berlayer', detail:false });
  assert.deepEqual(flat, { product:'berlayer', detail:true });
  assert.equal(eventFor(home, '?q=960'), null);
  assert.equal(eventFor(home, '201B-#11-155'), null);
  assert.equal(eventFor('https://berlayar.junwei.ng', 'detail'), null);
  const days = increment({}, '2026-12-24', view);
  increment(days, '2026-12-24', flat);
  const current = snapshot(days, history, new Date('2026-12-24T17:00Z'));
  assert.equal(current.rows.at(-1).berlayer, null);
  assert.equal(summarize(current.rows, ['berlayer']).days, 0);
  const published = snapshot(days, history, new Date('2026-12-26T01:00Z'));
  assert.deepEqual(published.rows.slice(-3).map(d => d.berlayer), [null, [2, 1], [0, 0]]);
  assert.deepEqual(published.rows.at(-2).labs, [0, 0]);
  assert.equal(summarize(published.rows, ['berlayer']).days, 2);
});

test('Chencharu window previews count separately from Berlayar', () => {
  const origin = 'https://chencharu.junwei.ng';
  const days = increment({}, '2026-12-24', eventFor(origin, 'view'));
  increment(days, '2026-12-24', eventFor(origin, 'detail'));
  const data = snapshot(days, history, new Date('2026-12-25T02:00Z'));
  assert.equal(data.rows.at(-2).chencharu, null);
  assert.deepEqual(data.rows.at(-1).chencharu,[2,1]);
  assert.deepEqual(data.rows.at(-1).berlayer,[0,0]);
  assert.equal(eventFor(origin, '?stack=121'),null);
  assert.equal(eventFor('https://chencharu.junwei.ng.example.org', 'view'),null);
});
