import { report } from '../lib/store.mjs';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  const data = await report();
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=900, stale-while-revalidate=3600');
  res.json(data);
}
