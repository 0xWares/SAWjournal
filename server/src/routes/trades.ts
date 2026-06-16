import { Router } from 'express';
import {
  createTrade,
  getTrades,
  getTrade,
  updateTrade,
  deleteTrade,
  duplicateTrade,
  toggleArchive,
} from '../controllers/tradeController';
import { authenticate } from '../middlewares/auth';

const router = Router();

// All trade routes require authentication
router.use(authenticate);

router.post('/', createTrade);
router.get('/', getTrades);
router.get('/:id', getTrade);
router.patch('/:id', updateTrade);
router.delete('/:id', deleteTrade);
router.post('/:id/duplicate', duplicateTrade);
router.patch('/:id/archive', toggleArchive);

export default router;