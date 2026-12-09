import { parseJsonBody, signAdminToken, verifyAdminCredentials } from '../_lib/adminAuth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const { username, password } = parseJsonBody(req);
    const valid = await verifyAdminCredentials(username, password);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }
    const token = signAdminToken();
    return res.status(200).json({ token, role: 'admin' });
  } catch (err) {
    console.error('[Vercel Admin Login Error]', err);
    return res.status(500).json({ error: 'Admin login failed' });
  }
}
