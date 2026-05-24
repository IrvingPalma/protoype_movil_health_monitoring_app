import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { AppointmentStatus, AppointmentType } from '@prisma/client';
import prisma from '../lib/prisma';
import { agoraService } from '../services/agora.service';

const generateTokenSchema = z.object({
  channelName: z.string().min(1),
  uid: z.number().int().min(0).optional().default(0),
  role: z.enum(['publisher', 'subscriber']).optional().default('publisher'),
});

export async function generateToken(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = generateTokenSchema.parse(req.body);

    const token = agoraService.generateToken(
      data.channelName,
      data.uid,
      data.role
    );

    res.status(200).json({
      success: true,
      data: {
        token,
        channelName: data.channelName,
        agoraAppId: process.env.AGORA_APP_ID,
        uid: data.uid,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getCallHistory(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const patientId = req.query['patientId'] as string | undefined;
    const page = parseInt(req.query['page'] as string) || 1;
    const limit = parseInt(req.query['limit'] as string) || 10;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {
      type: AppointmentType.TELEMEDICINE,
      status: AppointmentStatus.COMPLETED,
    };

    if (patientId) where['patientId'] = patientId;

    const [calls, total] = await Promise.all([
      prisma.appointment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { scheduledAt: 'desc' },
        include: {
          patient: { select: { firstName: true, lastName: true } },
          doctor: { select: { firstName: true, lastName: true, specialty: true } },
        },
      }),
      prisma.appointment.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: calls,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function startCall(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { appointmentId } = req.params;

    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        patient: { select: { firstName: true, lastName: true } },
        doctor: { select: { firstName: true, lastName: true } },
      },
    });

    if (!appointment) {
      res.status(404).json({ success: false, error: 'Appointment not found.' });
      return;
    }

    if (appointment.type !== AppointmentType.TELEMEDICINE) {
      res.status(400).json({
        success: false,
        error: 'This appointment is not a telemedicine appointment.',
      });
      return;
    }

    if (
      appointment.status !== AppointmentStatus.SCHEDULED &&
      appointment.status !== AppointmentStatus.CONFIRMED
    ) {
      res.status(400).json({
        success: false,
        error: `Cannot start call for appointment with status: ${appointment.status}.`,
      });
      return;
    }

    const channelName =
      appointment.agoraChannel ??
      agoraService.generateChannelName(appointmentId);

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status: AppointmentStatus.IN_PROGRESS,
        agoraChannel: channelName,
      },
    });

    const token = agoraService.generateToken(channelName, 0, 'publisher');

    res.status(200).json({
      success: true,
      data: {
        appointment: updated,
        channelName,
        token,
        agoraAppId: process.env.AGORA_APP_ID,
      },
      message: 'Call started successfully.',
    });
  } catch (error) {
    next(error);
  }
}

export async function endCall(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { appointmentId } = req.params;

    const appointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!appointment) {
      res.status(404).json({ success: false, error: 'Appointment not found.' });
      return;
    }

    if (appointment.status !== AppointmentStatus.IN_PROGRESS) {
      res.status(400).json({
        success: false,
        error: `Cannot end call for appointment with status: ${appointment.status}.`,
      });
      return;
    }

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: { status: AppointmentStatus.COMPLETED },
    });

    res.status(200).json({
      success: true,
      data: updated,
      message: 'Call ended successfully.',
    });
  } catch (error) {
    next(error);
  }
}
