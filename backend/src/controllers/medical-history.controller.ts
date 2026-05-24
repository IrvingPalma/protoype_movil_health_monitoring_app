import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma';

const createRecordSchema = z.object({
  patientId: z.string().uuid(),
  doctorId: z.string().uuid().optional(),
  diagnosis: z.string().min(1, 'Diagnosis is required'),
  symptoms: z.array(z.string()).optional().default([]),
  treatment: z.string().optional(),
  notes: z.string().optional(),
  visitDate: z.string().datetime().optional(),
});

const updateRecordSchema = z.object({
  diagnosis: z.string().min(1).optional(),
  symptoms: z.array(z.string()).optional(),
  treatment: z.string().optional(),
  notes: z.string().optional(),
  visitDate: z.string().datetime().optional(),
});

export async function createRecord(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = createRecordSchema.parse(req.body);

    const patientExists = await prisma.patient.findUnique({
      where: { id: data.patientId },
    });

    if (!patientExists) {
      res.status(404).json({ success: false, error: 'Patient not found.' });
      return;
    }

    const record = await prisma.medicalRecord.create({
      data: {
        patientId: data.patientId,
        doctorId: data.doctorId,
        diagnosis: data.diagnosis,
        symptoms: data.symptoms,
        treatment: data.treatment,
        notes: data.notes,
        visitDate: data.visitDate ? new Date(data.visitDate) : new Date(),
      },
    });

    res.status(201).json({
      success: true,
      data: record,
      message: 'Medical record created successfully.',
    });
  } catch (error) {
    next(error);
  }
}

export async function getRecords(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page = parseInt(req.query['page'] as string) || 1;
    const limit = parseInt(req.query['limit'] as string) || 10;
    const patientId = req.query['patientId'] as string | undefined;

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {
      deletedAt: null,
    };

    if (patientId) where['patientId'] = patientId;

    const [records, total] = await Promise.all([
      prisma.medicalRecord.findMany({
        where,
        skip,
        take: limit,
        orderBy: { visitDate: 'desc' },
      }),
      prisma.medicalRecord.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: records,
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

export async function getRecordById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    const record = await prisma.medicalRecord.findFirst({
      where: { id, deletedAt: null },
    });

    if (!record) {
      res.status(404).json({ success: false, error: 'Medical record not found.' });
      return;
    }

    res.status(200).json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
}

export async function updateRecord(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const data = updateRecordSchema.parse(req.body);

    const existing = await prisma.medicalRecord.findFirst({
      where: { id, deletedAt: null },
    });

    if (!existing) {
      res.status(404).json({ success: false, error: 'Medical record not found.' });
      return;
    }

    const updateData: {
      diagnosis?: string;
      symptoms?: string[];
      treatment?: string;
      notes?: string;
      visitDate?: Date;
    } = {};

    if (data.diagnosis) updateData.diagnosis = data.diagnosis;
    if (data.symptoms) updateData.symptoms = data.symptoms;
    if (data.treatment !== undefined) updateData.treatment = data.treatment;
    if (data.notes !== undefined) updateData.notes = data.notes;
    if (data.visitDate) updateData.visitDate = new Date(data.visitDate);

    const record = await prisma.medicalRecord.update({
      where: { id },
      data: updateData,
    });

    res.status(200).json({
      success: true,
      data: record,
      message: 'Medical record updated successfully.',
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteRecord(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    const existing = await prisma.medicalRecord.findFirst({
      where: { id, deletedAt: null },
    });

    if (!existing) {
      res.status(404).json({ success: false, error: 'Medical record not found.' });
      return;
    }

    // Soft delete
    await prisma.medicalRecord.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    res.status(200).json({
      success: true,
      message: 'Medical record deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}
