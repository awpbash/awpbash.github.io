import { eventFor } from '../lib/stats.mjs';
import { record } from '../lib/store.mjs';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  if (!req.headers['content-type']?.startsWith('text/plain')) return res.status(415).end();
  const event = eventFor(req.headers.origin, req.body);
  if (!event) return res.status(400).end();
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
  if (req.headers.dnt !== '1' && req.headers['sec-gpc'] !== '1') await record(event);
  res.status(204).end();
}
