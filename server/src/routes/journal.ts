import { Router } from 'express';
import {
  createEntry,
  getEntries,
  getEntry,
  updateEntry,
  deleteEntry,
} from '../controllers/journalController';
import { authenticate } from '../middlewares/auth';

const router = Router();

router.use(authenticate);

router.post('/', createEntry);
router.get('/', getEntries);
router.get('/:id', getEntry);
router.patch('/:id', updateEntry);
router.delete('/:id', deleteEntry);

export default router;