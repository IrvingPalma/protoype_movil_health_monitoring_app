export interface User {
  id: string;
  email: string;
  role: 'PATIENT' | 'DOCTOR' | 'ADMIN' | 'CAREGIVER';
}

export interface Patient {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  phone?: string;
  bloodType?: string;
  allergies: string[];
}

export interface Doctor {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  specialty: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  doctor?: Doctor;
  scheduledAt: string;
  type: 'IN_PERSON' | 'TELEMEDICINE';
  status: 'SCHEDULED' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  notes?: string;
  agoraChannel?: string;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  diagnosis: string;
  treatment?: string;
  notes?: string;
  recordDate: string;
}

export interface Medication {
  id: string;
  patientId: string;
  name: string;
  dosage: string;
  frequency: string;
  startDate: string;
  endDate?: string;
  active: boolean;
  reminders: Reminder[];
}

export interface Reminder {
  id: string;
  medicationId: string;
  time: string;
  taken: boolean;
  takenAt?: string;
}

export interface AssistantMessage {
  role: 'user' | 'model';
  text: string;
  timestamp?: string;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
}

export interface EmotionResult {
  emotion: string;
  confidence: number;
  emoji: string;
  description: string;
}

export interface AgoraToken {
  token: string;
  channel: string;
  uid: number;
}

export interface TodaySummary {
  upcomingAppointmentsCount: number;
  pendingRemindersCount: number;
  takenRemindersCount: number;
  totalRemindersCount: number;
}

export interface RegisterData {
  email: string;
  password: string;
  role: 'PATIENT' | 'CAREGIVER';
  firstName: string;
  lastName: string;
  dateOfBirth?: string;
  phone?: string;
}

export interface CreateAppointmentData {
  doctorId: string;
  scheduledAt: string;
  type: 'IN_PERSON' | 'TELEMEDICINE';
  notes?: string;
}

export interface CreateMedicationData {
  name: string;
  dosage: string;
  frequency: string;
  startDate: string;
  endDate?: string;
  reminderTimes: string[];
}

export interface CreateMedicalRecordData {
  diagnosis: string;
  treatment?: string;
  notes?: string;
  recordDate: string;
}
