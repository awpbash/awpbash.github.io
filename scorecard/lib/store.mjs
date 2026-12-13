import { get, put, BlobPreconditionFailedError } from '@vercel/blob';
import { increment, dayOf, snapshot } from './stats.mjs';
import history from '../history.json' with { type: 'json' };

const options = { access: 'private', contentType: 'application/json', addRandomSuffix: false };
const totals = 'daily/v1.json';
const published = 'reports/latest.json';

async function read(path) {
  const file = await get(path, { access: 'private', useCache: false });
  if (!file) return null;
  return { value: await new Response(file.stream).json(), etag: file.blob.etag };
}

export async function record(event) {
  const day = dayOf(new Date());
  for (let attempt = 0; attempt < 5; attempt++) {
    const previous = await read(totals);
    const value = increment(previous?.value ?? {}, day, event);
    try {
      await put(totals, JSON.stringify(value), {
        ...options, allowOverwrite: !!previous, ifMatch: previous?.etag,
      });
      return;
    } catch (error) {
      // Two page loads may have read the same version or both created the first file.
      if (!(error instanceof BlobPreconditionFailedError) && (previous || !/already exists/i.test(error.message))) throw error;
      await new Promise(resolve => setTimeout(resolve, 25 + Math.random() * 100));
    }
  }
  throw Error('Could not record page view');
}

export async function publish(now = new Date()) {
  const days = await read(totals);
  const report = snapshot(days?.value ?? {}, history, now);
  await put(published, JSON.stringify(report), { ...options, allowOverwrite: true });
  return report;
}

export async function report() {
  return (await read(published))?.value ?? snapshot({}, history, new Date('2026-12-13T12:00:00Z'));
}
