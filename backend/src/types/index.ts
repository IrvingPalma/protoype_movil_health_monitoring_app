import { Role, AppointmentType, AppointmentStatus } from '@prisma/client';

export interface JwtPayload {
  userId: string;
  email: string;
  role: Role;
  iat?: number;
  exp?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateAppointmentDto {
  patientId: string;
  doctorId: string;
  type: AppointmentType;
  scheduledAt: string;
  duration?: number;
  notes?: string;
}

export interface UpdateAppointmentDto {
  status?: AppointmentStatus;
  scheduledAt?: string;
  duration?: number;
  notes?: string;
}

export interface CreateMedicalRecordDto {
  patientId: string;
  doctorId?: string;
  diagnosis: string;
  symptoms?: string[];
  treatment?: string;
  notes?: string;
  visitDate?: string;
}

export interface CreateMedicationDto {
  patientId: string;
  name: string;
  dosage: string;
  frequency: string;
  instructions?: string;
  startDate?: string;
  endDate?: string;
  reminderTimes: string[];
}

export interface AssistantMessageDto {
  role: 'user' | 'model';
  text: string;
}

export interface EmotionAnalysisResult {
  emotion: string;
  confidence: number;
  description: string;
}

export interface GeminiChatHistory {
  role: string;
  parts: { text: string }[];
}

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}
