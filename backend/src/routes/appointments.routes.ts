import { Router } from 'express';
import {
  createAppointment,
  getAppointments,
  getAppointmentById,
  updateAppointment,
  cancelAppointment,
  getUpcomingAppointments,
} from '../controllers/appointments.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

// GET /api/v1/appointments/upcoming
router.get('/upcoming', getUpcomingAppointments);

// GET /api/v1/appointments
router.get('/', getAppointments);

// POST /api/v1/appointments
router.post('/', createAppointment);

// GET /api/v1/appointments/:id
router.get('/:id', getAppointmentById);

// PUT /api/v1/appointments/:id
router.put('/:id', updateAppointment);

// DELETE /api/v1/appointments/:id  (cancel)
router.delete('/:id', cancelAppointment);

export default router;
