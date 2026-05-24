import 'dotenv/config';
import express from 'express';
import http from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import cron from 'node-cron';

import { mountRoutes } from './routes';
import { errorMiddleware } from './middleware/error.middleware';
import { notificationsService } from './services/notifications.service';
import prisma from './lib/prisma';

const app = express();
const httpServer = http.createServer(app);

// ─── Socket.IO Setup ──────────────────────────────────────────────────────────
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:8081',
    methods: ['GET', 'POST'],
  },
});

io.on('connection', (socket: Socket) => {
  console.log(`[Socket.IO] Client connected: ${socket.id}`);

  socket.on('join-room', (roomId: string, userId: string) => {
    socket.join(roomId);
    socket.to(roomId).emit('user-joined', { userId, socketId: socket.id });
    console.log(`[Socket.IO] User ${userId} joined room ${roomId}`);
  });

  socket.on('leave-room', (roomId: string, userId: string) => {
    socket.leave(roomId);
    socket.to(roomId).emit('user-left', { userId, socketId: socket.id });
    console.log(`[Socket.IO] User ${userId} left room ${roomId}`);
  });

  socket.on('offer', (data: { roomId: string; offer: RTCSessionDescriptionInit }) => {
    socket.to(data.roomId).emit('offer', {
      offer: data.offer,
      from: socket.id,
    });
  });

  socket.on('answer', (data: { roomId: string; answer: RTCSessionDescriptionInit }) => {
    socket.to(data.roomId).emit('answer', {
      answer: data.answer,
      from: socket.id,
    });
  });

  socket.on(
    'ice-candidate',
    (data: { roomId: string; candidate: RTCIceCandidateInit }) => {
      socket.to(data.roomId).emit('ice-candidate', {
        candidate: data.candidate,
        from: socket.id,
      });
    }
  );

  socket.on('disconnect', (reason) => {
    console.log(`[Socket.IO] Client disconnected: ${socket.id}. Reason: ${reason}`);
  });
});

// ─── Express Middleware ───────────────────────────────────────────────────────
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:8081',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting: 100 requests per 15 minutes
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many requests, please try again later.',
  },
});

app.use('/api/', limiter);

// ─── Routes ───────────────────────────────────────────────────────────────────
mountRoutes(app);

// ─── Error Handling ───────────────────────────────────────────────────────────
app.use(errorMiddleware);

// ─── Cron Jobs ────────────────────────────────────────────────────────────────
// Check medication reminders every minute
cron.schedule('* * * * *', async () => {
  await notificationsService.scheduleReminderCheck();
});

// ─── Server Startup ───────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT ?? '3001', 10);

async function startServer(): Promise<void> {
  try {
    // Verify DB connection
    await prisma.$connect();
    console.log('[Database] Connected successfully.');

    httpServer.listen(PORT, () => {
      console.log(`[Server] Running on port ${PORT}`);
      console.log(`[Server] Environment: ${process.env.NODE_ENV ?? 'development'}`);
      console.log(`[Server] API base: http://localhost:${PORT}/api/v1`);
    });
  } catch (error) {
    console.error('[Server] Failed to start:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('[Server] SIGTERM received. Shutting down gracefully...');
  await prisma.$disconnect();
  httpServer.close(() => {
    console.log('[Server] HTTP server closed.');
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('[Server] SIGINT received. Shutting down gracefully...');
  await prisma.$disconnect();
  httpServer.close(() => {
    console.log('[Server] HTTP server closed.');
    process.exit(0);
  });
});

startServer();
