import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { AppointmentType, AppointmentStatus } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import prisma from '../lib/prisma';

const createAppointmentSchema = z.object({
  patientId: z.string().uuid(),
  doctorId: z.string().uuid(),
  type: z.nativeEnum(AppointmentType).default('IN_PERSON'),
  scheduledAt: z.string().datetime(),
  duration: z.number().int().min(15).max(180).optional().default(30),
  notes: z.string().optional(),
});

const updateAppointmentSchema = z.object({
  status: z.nativeEnum(AppointmentStatus).optional(),
  scheduledAt: z.string().datetime().optional(),
  duration: z.number().int().min(15).max(180).optional(),
  notes: z.string().optional(),
});

export async function createAppointment(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = createAppointmentSchema.parse(req.body);

    let agoraChannel: string | undefined;
    if (data.type === AppointmentType.TELEMEDICINE) {
      agoraChannel = `appt-${uuidv4()}`;
    }

    const appointment = await prisma.appointment.create({
      data: {
        patientId: data.patientId,
        doctorId: data.doctorId,
        type: data.type,
        scheduledAt: new Date(data.scheduledAt),
        duration: data.duration,
        notes: data.notes,
        agoraChannel,
      },
      include: {
        patient: {
          select: { firstName: true, lastName: true },
        },
        doctor: {
          select: { firstName: true, lastName: true, specialty: true },
        },
      },
    });

    res.status(201).json({
      success: true,
      data: appointment,
      message: 'Appointment created successfully.',
    });
  } catch (error) {
    next(error);
  }
}

export async function getAppointments(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page = parseInt(req.query['page'] as string) || 1;
    const limit = parseInt(req.query['limit'] as string) || 10;
    const patientId = req.query['patientId'] as string | undefined;
    const doctorId = req.query['doctorId'] as string | undefined;
    const status = req.query['status'] as AppointmentStatus | undefined;
    const date = req.query['date'] as string | undefined;

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (patientId) where['patientId'] = patientId;
    if (doctorId) where['doctorId'] = doctorId;
    if (status) where['status'] = status;

    if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      where['scheduledAt'] = { gte: start, lte: end };
    }

    const [appointments, total] = await Promise.all([
      prisma.appointment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { scheduledAt: 'desc' },
        include: {
          patient: {
            select: { firstName: true, lastName: true, phone: true },
          },
          doctor: {
            select: { firstName: true, lastName: true, specialty: true },
          },
        },
      }),
      prisma.appointment.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: appointments,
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

export async function getAppointmentById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
            phone: true,
            bloodType: true,
            allergies: true,
          },
        },
        doctor: {
          select: {
            firstName: true,
            lastName: true,
            specialty: true,
            licenseNumber: true,
          },
        },
      },
    });

    if (!appointment) {
      res.status(404).json({ success: false, error: 'Appointment not found.' });
      return;
    }

    res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
}

export async function updateAppointment(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const data = updateAppointmentSchema.parse(req.body);

    const existing = await prisma.appointment.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, error: 'Appointment not found.' });
      return;
    }

    const updateData: {
      status?: AppointmentStatus;
      scheduledAt?: Date;
      duration?: number;
      notes?: string;
    } = {};

    if (data.status) updateData.status = data.status;
    if (data.scheduledAt) updateData.scheduledAt = new Date(data.scheduledAt);
    if (data.duration) updateData.duration = data.duration;
    if (data.notes !== undefined) updateData.notes = data.notes;

    const appointment = await prisma.appointment.update({
      where: { id },
      data: updateData,
      include: {
        patient: { select: { firstName: true, lastName: true } },
        doctor: { select: { firstName: true, lastName: true, specialty: true } },
      },
    });

    res.status(200).json({
      success: true,
      data: appointment,
      message: 'Appointment updated successfully.',
    });
  } catch (error) {
    next(error);
  }
}

export async function cancelAppointment(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    const existing = await prisma.appointment.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, error: 'Appointment not found.' });
      return;
    }

    if (existing.status === AppointmentStatus.CANCELLED) {
      res.status(400).json({
        success: false,
        error: 'Appointment is already cancelled.',
      });
      return;
    }

    if (existing.status === AppointmentStatus.COMPLETED) {
      res.status(400).json({
        success: false,
        error: 'Cannot cancel a completed appointment.',
      });
      return;
    }

    const appointment = await prisma.appointment.update({
      where: { id },
      data: { status: AppointmentStatus.CANCELLED },
    });

    res.status(200).json({
      success: true,
      data: appointment,
      message: 'Appointment cancelled successfully.',
    });
  } catch (error) {
    next(error);
  }
}

export async function getUpcomingAppointments(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Unauthorized.' });
      return;
    }

    const now = new Date();
    const sevenDaysLater = new Date();
    sevenDaysLater.setDate(now.getDate() + 7);

    let patientId: string | undefined;
    let doctorId: string | undefined;

    if (req.user.role === 'PATIENT' || req.user.role === 'CAREGIVER') {
      const patient = await prisma.patient.findUnique({
        where: { userId: req.user.userId },
      });
      if (patient) patientId = patient.id;
    } else if (req.user.role === 'DOCTOR') {
      const doctor = await prisma.doctor.findUnique({
        where: { userId: req.user.userId },
      });
      if (doctor) doctorId = doctor.id;
    }

    const where: Record<string, unknown> = {
      scheduledAt: { gte: now, lte: sevenDaysLater },
      status: {
        in: [AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED],
      },
    };

    if (patientId) where['patientId'] = patientId;
    if (doctorId) where['doctorId'] = doctorId;

    const appointments = await prisma.appointment.findMany({
      where,
      orderBy: { scheduledAt: 'asc' },
      include: {
        patient: { select: { firstName: true, lastName: true } },
        doctor: { select: { firstName: true, lastName: true, specialty: true } },
      },
    });

    res.status(200).json({ success: true, data: appointments });
  } catch (error) {
    next(error);
  }
}
