import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma';
import { geminiService, ChatMessage } from '../services/gemini.service';
import { speechService } from '../services/speech.service';

const chatSchema = z.object({
  message: z.string().min(1, 'Message is required'),
  conversationId: z.string().uuid().optional(),
  patientId: z.string().uuid(),
});

const analyzeEmotionSchema = z.object({
  imageBase64: z.string().min(1, 'Image data is required'),
  patientId: z.string().uuid(),
});

interface StoredMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export async function chat(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = chatSchema.parse(req.body);

    let conversationId = data.conversationId;
    let storedMessages: StoredMessage[] = [];

    // Load existing conversation if conversationId provided
    if (conversationId) {
      const conversation = await prisma.assistantConversation.findUnique({
        where: { id: conversationId },
      });

      if (conversation) {
        storedMessages = conversation.messages as StoredMessage[];
      }
    }

    // Convert stored messages to Gemini history format
    const geminiHistory: ChatMessage[] = storedMessages.map((msg) => ({
      role: msg.role,
      parts: [{ text: msg.text }],
    }));

    // Call Gemini
    const geminiResult = await geminiService.chat(geminiHistory, data.message);

    // Execute intent actions if present
    let actionData: unknown = null;

    if (geminiResult.intent) {
      try {
        actionData = await executeIntent(
          geminiResult.intent,
          geminiResult.params as Record<string, unknown>,
          data.patientId
        );
      } catch (intentError) {
        console.error(`[Assistant] Intent execution error (${geminiResult.intent}):`, intentError);
      }
    }

    // Update stored messages
    const now = new Date().toISOString();
    const updatedMessages: StoredMessage[] = [
      ...storedMessages,
      { role: 'user', text: data.message, timestamp: now },
      { role: 'model', text: geminiResult.text, timestamp: now },
    ];

    // Save or update conversation
    if (conversationId) {
      await prisma.assistantConversation.update({
        where: { id: conversationId },
        data: { messages: updatedMessages },
      });
    } else {
      const newConversation = await prisma.assistantConversation.create({
        data: {
          patientId: data.patientId,
          messages: updatedMessages,
        },
      });
      conversationId = newConversation.id;
    }

    res.status(200).json({
      success: true,
      data: {
        reply: geminiResult.text,
        intent: geminiResult.intent ?? null,
        data: actionData,
        conversationId,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function executeIntent(
  intent: string,
  params: Record<string, unknown> = {},
  patientId: string
): Promise<unknown> {
  switch (intent) {
    case 'CHECK_MEDICATIONS': {
      const medications = await prisma.medication.findMany({
        where: { patientId, active: true },
        include: { reminders: { orderBy: { time: 'asc' } } },
        orderBy: { createdAt: 'desc' },
      });
      return medications;
    }

    case 'CHECK_HISTORY': {
      const records = await prisma.medicalRecord.findMany({
        where: { patientId, deletedAt: null },
        orderBy: { visitDate: 'desc' },
        take: 5,
      });
      return records;
    }

    case 'SCHEDULE_APPOINTMENT': {
      // Return available doctors as context for scheduling
      const doctors = await prisma.doctor.findMany({
        where: params['specialty']
          ? { specialty: { contains: String(params['specialty']), mode: 'insensitive' } }
          : {},
        select: {
          id: true,
          firstName: true,
          lastName: true,
          specialty: true,
        },
        take: 5,
      });
      return { doctors, requestedParams: params };
    }

    case 'CANCEL_APPOINTMENT': {
      if (params['appointmentId']) {
        const appointment = await prisma.appointment.findUnique({
          where: { id: String(params['appointmentId']) },
        });
        return appointment;
      }
      // Return upcoming appointments so user can choose which to cancel
      const upcoming = await prisma.appointment.findMany({
        where: {
          patientId,
          status: { in: ['SCHEDULED', 'CONFIRMED'] },
          scheduledAt: { gte: new Date() },
        },
        include: {
          doctor: { select: { firstName: true, lastName: true, specialty: true } },
        },
        orderBy: { scheduledAt: 'asc' },
        take: 5,
      });
      return upcoming;
    }

    case 'GENERAL_QUERY':
    default:
      return null;
  }
}

export async function transcribeAudio(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, error: 'No audio file uploaded.' });
      return;
    }

    const audioBuffer = req.file.buffer;
    const encoding = (req.query['encoding'] as string) || 'LINEAR16';
    const sampleRate = parseInt(req.query['sampleRate'] as string) || 16000;
    const languageCode = (req.query['languageCode'] as string) || 'es-PE';

    const transcript = await speechService.transcribeAudio(
      audioBuffer,
      encoding,
      sampleRate,
      languageCode
    );

    res.status(200).json({
      success: true,
      data: { transcript },
    });
  } catch (error) {
    next(error);
  }
}

export async function analyzeEmotion(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = analyzeEmotionSchema.parse(req.body);

    const result = await geminiService.analyzeEmotion(data.imageBase64);

    // Save emotion log to DB
    const emotionLog = await prisma.emotionLog.create({
      data: {
        patientId: data.patientId,
        emotion: result.emotion,
        confidence: result.confidence,
        description: result.description,
      },
    });

    res.status(200).json({
      success: true,
      data: {
        ...result,
        logId: emotionLog.id,
        timestamp: emotionLog.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
}
