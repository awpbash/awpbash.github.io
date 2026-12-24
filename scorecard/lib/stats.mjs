export const products = ['portfolio', 'labs', 'opends', 'simmer', 'travel', 'berlayer', 'chencharu'];
export const berlayarStart = '2026-12-24';
export const chencharuStart = '2026-12-24';
export const startDay = '2026-12-13';
export const dayOf = date => date.toISOString().slice(0, 10);
export const shift = (day, n) => dayOf(new Date(Date.parse(day) + n * 86400000));

// The browser classifies pages locally. Never accept a location, identifier or numeric count.
export function eventFor(origin, kind) {
  if (origin === 'https://junwei.ng' && ['lab', 'experiment'].includes(kind)) {
    return { product: 'labs', detail: kind === 'experiment' };
  }
  const product = products.find(p => origin === 'https://' + (p === 'portfolio' ? '' : p + '.') + 'junwei.ng');
  if (!product || !['view', 'detail'].includes(kind)) return null;
  return { product, detail: kind === 'detail' };
}

export function increment(days, day, event) {
  const row = days[day] ??= {};
  const counts = row[event.product] ??= [0, 0];
  counts[0]++;
  if (event.detail) counts[1]++;
  for (const key of Object.keys(days)) if (key < shift(day, -62)) delete days[key];
  return days;
}

// Only publish closed UTC days. null = unmeasured, [0,0] = measured and quiet.
export function snapshot(days, history, now) {
  const today = dayOf(now);
  const rows = [];
  for (let n = -56; n < 0; n++) {
    const date = shift(today, n);
    if (date < startDay && !history[date]) continue;
    const source = date < startDay ? history[date] : days[date];
    const row = { date };
    for (const p of products) {
      if ((p === 'berlayer' && date < berlayarStart) || (p === 'chencharu' && date < chencharuStart)) {
        row[p] = null;
        continue;
      }
      const pair = source?.[p];
      if (!pair) row[p] = date < startDay ? null : [0, 0];
      else {
        const [views, details] = pair;
        if (![views, details].every(x => Number.isSafeInteger(x) && x >= 0) || details > views) throw Error('Invalid counts');
        row[p] = [views, details];
      }
    }
    rows.push(row);
  }
  return { updated: now.toISOString(), rows };
}

export function summarize(rows, selection) {
  let views = 0, details = 0, active = 0, days = 0;
  const points = rows.map(row => {
    const values = selection.map(p => row[p]).filter(Boolean);
    if (!values.length) return null;
    const count = values.reduce((s, v) => s + v[0], 0);
    views += count;
    details += values.reduce((s, v) => s + v[1], 0);
    active += Number(count > 0);
    days++;
    return count;
  });
  return { views, details, active, days, points };
}
