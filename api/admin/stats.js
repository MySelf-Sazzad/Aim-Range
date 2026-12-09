import { verifyAdminRequest } from '../_lib/adminAuth.js';
import { getAnalyticsSummary } from '../_lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const auth = verifyAdminRequest(req);
  if (!auth.ok) {
    return res.status(auth.status).json({ error: auth.error });
  }
  try {
    const summary = await getAnalyticsSummary();
    return res.status(200).json(summary);
  } catch (err) {
    console.error('[Vercel Admin Stats Error]', err);
    return res.status(500).json({ error: 'Failed to load admin analytics' });
  }
}
