import { Router } from 'express';
import {
  createMedication,
  getMedications,
  getMedicationById,
  updateMedication,
  deactivateMedication,
  markReminderTaken,
  getTodayReminders,
} from '../controllers/medications.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

// GET /api/v1/medications/today-reminders
router.get('/today-reminders', getTodayReminders);

// GET /api/v1/medications
router.get('/', getMedications);

// POST /api/v1/medications
router.post('/', createMedication);

// GET /api/v1/medications/:id
router.get('/:id', getMedicationById);

// PUT /api/v1/medications/:id
router.put('/:id', updateMedication);

// DELETE /api/v1/medications/:id (deactivate)
router.delete('/:id', deactivateMedication);

// POST /api/v1/medications/reminders/:id/take
router.post('/reminders/:id/take', markReminderTaken);

export default router;
