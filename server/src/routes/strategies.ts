import { Router } from 'express';
import {
  createStrategy,
  getStrategies,
  getStrategy,
  updateStrategy,
  deleteStrategy,
} from '../controllers/strategyController';
import { authenticate } from '../middlewares/auth';

const router = Router();

router.use(authenticate);

router.post('/', createStrategy);
router.get('/', getStrategies);
router.get('/:id', getStrategy);
router.patch('/:id', updateStrategy);
router.delete('/:id', deleteStrategy);

export default router;