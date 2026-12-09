import { parseJsonBody } from '../_lib/adminAuth.js';
import { recordVisitorPing } from '../_lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const body = parseJsonBody(req);
    const result = await recordVisitorPing(req, body);
    return res.status(200).json(result);
  } catch (err) {
    console.error('[Vercel Analytics Ping Error]', err);
    return res.status(500).json({ error: 'Analytics tracking failed' });
  }
}
