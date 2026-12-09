import express from 'express';
import {
  requireAdmin,
  signAdminToken,
  verifyAdminCredentials,
} from '../middleware/adminAuth.js';
import { buildAdminAnalyticsSummary } from './analytics.js';

const router = express.Router();

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    const valid = await verifyAdminCredentials(username, password);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid admin credentials' });
    }
    const token = signAdminToken();
    return res.json({ token, role: 'admin' });
  } catch (err) {
    console.error('[Admin Login Error]', err);
    return res.status(500).json({ error: 'Admin login failed' });
  }
});

router.get('/stats', requireAdmin, async (_req, res) => {
  try {
    const summary = await buildAdminAnalyticsSummary();
    return res.json(summary);
  } catch (err) {
    console.error('[Admin Stats Error]', err);
    return res.status(500).json({ error: 'Failed to load admin analytics' });
  }
});

export default router;
