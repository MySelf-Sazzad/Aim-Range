import { Router } from 'express';
import {
  getUserSettings,
  saveNamedConfiguration,
  saveUserSettings,
} from '../controllers/settingsController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.get('/', requireAuth, getUserSettings);
router.put('/', requireAuth, saveUserSettings);
router.post('/configurations', requireAuth, saveNamedConfiguration);

export default router;
