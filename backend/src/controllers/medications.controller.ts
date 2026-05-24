import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma';

const createMedicationSchema = z.object({
  patientId: z.string().uuid(),
  name: z.string().min(1, 'Medication name is required'),
  dosage: z.string().min(1, 'Dosage is required'),
  frequency: z.string().min(1, 'Frequency is required'),
  instructions: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  reminderTimes: z
    .array(z.string().regex(/^\d{2}:\d{2}$/, 'Time must be in HH:mm format'))
    .min(1, 'At least one reminder time is required'),
});

const updateMedicationSchema = z.object({
  name: z.string().min(1).optional(),
  dosage: z.string().min(1).optional(),
  frequency: z.string().min(1).optional(),
  instructions: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  reminderTimes: z
    .array(z.string().regex(/^\d{2}:\d{2}$/))
    .optional(),
});

export async function createMedication(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = createMedicationSchema.parse(req.body);

    const patientExists = await prisma.patient.findUnique({
      where: { id: data.patientId },
    });

    if (!patientExists) {
      res.status(404).json({ success: false, error: 'Patient not found.' });
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      const medication = await tx.medication.create({
        data: {
          patientId: data.patientId,
          name: data.name,
          dosage: data.dosage,
          frequency: data.frequency,
          instructions: data.instructions,
          startDate: data.startDate ? new Date(data.startDate) : new Date(),
          endDate: data.endDate ? new Date(data.endDate) : null,
        },
      });

      const reminders = await Promise.all(
        data.reminderTimes.map((time) =>
          tx.reminder.create({
            data: {
              medicationId: medication.id,
              time,
            },
          })
        )
      );

      return { ...medication, reminders };
    });

    res.status(201).json({
      success: true,
      data: result,
      message: 'Medication created successfully.',
    });
  } catch (error) {
    next(error);
  }
}

export async function getMedications(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const patientId = req.query['patientId'] as string | undefined;

    const where: Record<string, unknown> = { active: true };
    if (patientId) where['patientId'] = patientId;

    const medications = await prisma.medication.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        reminders: {
          orderBy: { time: 'asc' },
        },
      },
    });

    res.status(200).json({ success: true, data: medications });
  } catch (error) {
    next(error);
  }
}

export async function getMedicationById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    const medication = await prisma.medication.findUnique({
      where: { id },
      include: {
        reminders: { orderBy: { time: 'asc' } },
      },
    });

    if (!medication) {
      res.status(404).json({ success: false, error: 'Medication not found.' });
      return;
    }

    res.status(200).json({ success: true, data: medication });
  } catch (error) {
    next(error);
  }
}

export async function updateMedication(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const data = updateMedicationSchema.parse(req.body);

    const existing = await prisma.medication.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, error: 'Medication not found.' });
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      const updateData: {
        name?: string;
        dosage?: string;
        frequency?: string;
        instructions?: string;
        startDate?: Date;
        endDate?: Date | null;
      } = {};

      if (data.name) updateData.name = data.name;
      if (data.dosage) updateData.dosage = data.dosage;
      if (data.frequency) updateData.frequency = data.frequency;
      if (data.instructions !== undefined) updateData.instructions = data.instructions;
      if (data.startDate) updateData.startDate = new Date(data.startDate);
      if (data.endDate) updateData.endDate = new Date(data.endDate);

      const medication = await tx.medication.update({
        where: { id },
        data: updateData,
      });

      if (data.reminderTimes && data.reminderTimes.length > 0) {
        // Delete old reminders and create new ones
        await tx.reminder.deleteMany({ where: { medicationId: id } });
        await Promise.all(
          data.reminderTimes.map((time) =>
            tx.reminder.create({
              data: { medicationId: id, time },
            })
          )
        );
      }

      return tx.medication.findUnique({
        where: { id: medication.id },
        include: { reminders: { orderBy: { time: 'asc' } } },
      });
    });

    res.status(200).json({
      success: true,
      data: result,
      message: 'Medication updated successfully.',
    });
  } catch (error) {
    next(error);
  }
}

export async function deactivateMedication(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    const existing = await prisma.medication.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, error: 'Medication not found.' });
      return;
    }

    const medication = await prisma.medication.update({
      where: { id },
      data: { active: false },
    });

    res.status(200).json({
      success: true,
      data: medication,
      message: 'Medication deactivated successfully.',
    });
  } catch (error) {
    next(error);
  }
}

export async function markReminderTaken(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    const reminder = await prisma.reminder.findUnique({ where: { id } });
    if (!reminder) {
      res.status(404).json({ success: false, error: 'Reminder not found.' });
      return;
    }

    if (reminder.taken) {
      res.status(400).json({
        success: false,
        error: 'Reminder already marked as taken.',
      });
      return;
    }

    const updated = await prisma.reminder.update({
      where: { id },
      data: { taken: true, takenAt: new Date() },
    });

    res.status(200).json({
      success: true,
      data: updated,
      message: 'Reminder marked as taken.',
    });
  } catch (error) {
    next(error);
  }
}

export async function getTodayReminders(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const patientId = req.query['patientId'] as string | undefined;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const where: Record<string, unknown> = {
      medication: {
        active: true,
        ...(patientId ? { patientId } : {}),
      },
      date: { gte: today, lte: todayEnd },
    };

    const reminders = await prisma.reminder.findMany({
      where,
      orderBy: { time: 'asc' },
      include: {
        medication: {
          select: { name: true, dosage: true, instructions: true },
        },
      },
    });

    // If no reminders exist for today yet, generate them from the reminder times
    if (reminders.length === 0 && patientId) {
      const medications = await prisma.medication.findMany({
        where: { patientId, active: true },
        include: { reminders: { orderBy: { time: 'asc' } } },
      });

      // Return the static reminder time slots for today
      const todaySlots = medications.flatMap((med) =>
        med.reminders.map((r) => ({
          id: r.id,
          medicationId: med.id,
          time: r.time,
          taken: r.taken,
          takenAt: r.takenAt,
          date: today,
          medication: {
            name: med.name,
            dosage: med.dosage,
            instructions: med.instructions,
          },
        }))
      );

      res.status(200).json({ success: true, data: todaySlots });
      return;
    }

    res.status(200).json({ success: true, data: reminders });
  } catch (error) {
    next(error);
  }
}
