import { Router } from 'express';
import {
  getPatients,
  getPatientById,
  updatePatient,
} from '../controllers/patients.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

// GET /api/v1/patients — doctors and admins only
router.get('/', authorize('DOCTOR', 'ADMIN'), getPatients);

// GET /api/v1/patients/:id — own patient or admin/doctor
router.get('/:id', getPatientById);

// PUT /api/v1/patients/:id — own patient or admin
router.put('/:id', updatePatient);

export default router;
