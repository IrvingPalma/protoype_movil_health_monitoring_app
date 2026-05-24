import { Router } from 'express';
import {
  createRecord,
  getRecords,
  getRecordById,
  updateRecord,
  deleteRecord,
} from '../controllers/medical-history.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

// GET /api/v1/medical-history
router.get('/', getRecords);

// POST /api/v1/medical-history
router.post('/', createRecord);

// GET /api/v1/medical-history/:id
router.get('/:id', getRecordById);

// PUT /api/v1/medical-history/:id
router.put('/:id', updateRecord);

// DELETE /api/v1/medical-history/:id (soft delete)
router.delete('/:id', deleteRecord);

export default router;
