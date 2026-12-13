import { publish } from '../lib/store.mjs';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' || !process.env.CRON_SECRET ||
      req.headers.authorization !== 'Bearer ' + process.env.CRON_SECRET) return res.status(401).end();
  const result = await publish();
  res.json({ through: result.rows.at(-1).date, days: result.rows.length });
}
