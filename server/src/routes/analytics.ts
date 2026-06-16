import { Router } from 'express';
import {
  getDashboard,
  getEquityCurve,
  getDrawdown,
  getPairPerformance,
  getSessionPerformance,
  getRDistribution,
} from '../controllers/analyticsController';
import { authenticate } from '../middlewares/auth';

const router = Router();

router.use(authenticate);

router.get('/dashboard', getDashboard);
router.get('/equity-curve', getEquityCurve);
router.get('/drawdown', getDrawdown);
router.get('/pairs', getPairPerformance);
router.get('/sessions', getSessionPerformance);
router.get('/r-distribution', getRDistribution);

export default router;