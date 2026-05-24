import { Router } from 'express';
import {
  generateToken,
  getCallHistory,
  startCall,
  endCall,
} from '../controllers/telemedicine.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

// POST /api/v1/telemedicine/token
router.post('/token', generateToken);

// GET /api/v1/telemedicine/history
router.get('/history', getCallHistory);

// POST /api/v1/telemedicine/start/:appointmentId
router.post('/start/:appointmentId', startCall);

// POST /api/v1/telemedicine/end/:appointmentId
router.post('/end/:appointmentId', endCall);

export default router;
