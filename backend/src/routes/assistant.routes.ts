import { Router } from 'express';
import multer from 'multer';
import {
  chat,
  transcribeAudio,
  analyzeEmotion,
} from '../controllers/assistant.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// Configure multer for in-memory storage (audio files)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB limit
  },
  fileFilter: (_req, file, cb) => {
    const allowedMimeTypes = [
      'audio/wav',
      'audio/mpeg',
      'audio/mp4',
      'audio/ogg',
      'audio/webm',
      'audio/flac',
      'audio/x-wav',
      'audio/x-m4a',
    ];

    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported audio format: ${file.mimetype}`));
    }
  },
});

// All routes require authentication
router.use(authenticate);

// POST /api/v1/assistant/chat
router.post('/chat', chat);

// POST /api/v1/assistant/transcribe
router.post('/transcribe', upload.single('audio'), transcribeAudio);

// POST /api/v1/assistant/analyze-emotion
router.post('/analyze-emotion', analyzeEmotion);

export default router;
