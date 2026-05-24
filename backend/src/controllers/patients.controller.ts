import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma';

const updatePatientSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  dateOfBirth: z.string().datetime().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  emergencyContact: z.string().optional(),
  bloodType: z.string().optional(),
  allergies: z.array(z.string()).optional(),
  deviceToken: z.string().optional(),
});

export async function getPatients(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page = parseInt(req.query['page'] as string) || 1;
    const limit = parseInt(req.query['limit'] as string) || 10;
    const search = req.query['search'] as string | undefined;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (search) {
      where['OR'] = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { user: { email: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [patients, total] = await Promise.all([
      prisma.patient.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { email: true, role: true },
          },
        },
      }),
      prisma.patient.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      data: patients,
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

export async function getPatientById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    const patient = await prisma.patient.findUnique({
      where: { id },
      include: {
        user: {
          select: { email: true, role: true },
        },
        medications: {
          where: { active: true },
          include: { reminders: { orderBy: { time: 'asc' } } },
        },
      },
    });

    if (!patient) {
      res.status(404).json({ success: false, error: 'Patient not found.' });
      return;
    }

    // Allow only own patient data or admin/doctor
    if (
      req.user?.role === 'PATIENT' &&
      patient.userId !== req.user?.userId
    ) {
      res.status(403).json({ success: false, error: 'Access denied.' });
      return;
    }

    res.status(200).json({ success: true, data: patient });
  } catch (error) {
    next(error);
  }
}

export async function updatePatient(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    const data = updatePatientSchema.parse(req.body);

    const existing = await prisma.patient.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, error: 'Patient not found.' });
      return;
    }

    // Allow only own patient or admin
    if (
      req.user?.role === 'PATIENT' &&
      existing.userId !== req.user?.userId
    ) {
      res.status(403).json({ success: false, error: 'Access denied.' });
      return;
    }

    const updateData: {
      firstName?: string;
      lastName?: string;
      dateOfBirth?: Date;
      phone?: string;
      address?: string;
      emergencyContact?: string;
      bloodType?: string;
      allergies?: string[];
      deviceToken?: string;
    } = {};

    if (data.firstName) updateData.firstName = data.firstName;
    if (data.lastName) updateData.lastName = data.lastName;
    if (data.dateOfBirth) updateData.dateOfBirth = new Date(data.dateOfBirth);
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.address !== undefined) updateData.address = data.address;
    if (data.emergencyContact !== undefined)
      updateData.emergencyContact = data.emergencyContact;
    if (data.bloodType !== undefined) updateData.bloodType = data.bloodType;
    if (data.allergies) updateData.allergies = data.allergies;
    if (data.deviceToken !== undefined) updateData.deviceToken = data.deviceToken;

    const patient = await prisma.patient.update({
      where: { id },
      data: updateData,
      include: {
        user: { select: { email: true, role: true } },
      },
    });

    res.status(200).json({
      success: true,
      data: patient,
      message: 'Patient updated successfully.',
    });
  } catch (error) {
    next(error);
  }
}
