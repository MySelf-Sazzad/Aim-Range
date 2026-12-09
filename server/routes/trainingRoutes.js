import { Router } from 'express';
import { getTrainingHistory, submitTrainingResult } from '../controllers/trainingController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.post('/results', requireAuth, submitTrainingResult);
router.get('/history', requireAuth, getTrainingHistory);

export default router;
