import { Router } from 'express';
import {
  register,
  login,
  getMe,
  refreshToken,
  changePassword,
} from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// POST /api/v1/auth/register
router.post('/register', register);

// POST /api/v1/auth/login
router.post('/login', login);

// GET /api/v1/auth/me
router.get('/me', authenticate, getMe);

// POST /api/v1/auth/refresh
router.post('/refresh', authenticate, refreshToken);

// PUT /api/v1/auth/change-password
router.put('/change-password', authenticate, changePassword);

export default router;
