import axios, { AxiosInstance, InternalAxiosRequestConfig, AxiosResponse } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import {
  ApiResponse,
  Appointment,
  MedicalRecord,
  Medication,
  Reminder,
  AgoraToken,
  EmotionResult,
  User,
  Patient,
  CreateAppointmentData,
  CreateMedicalRecordData,
  CreateMedicationData,
  RegisterData,
} from '../types';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor — attach JWT token
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      const token = await SecureStore.getItemAsync('auth_token');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error reading token from SecureStore:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle 401 unauthorized
apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error) => {
    if (error.response?.status === 401) {
      try {
        await SecureStore.deleteItemAsync('auth_token');
        await SecureStore.deleteItemAsync('auth_user');
      } catch (e) {
        console.error('Error clearing auth data:', e);
      }
      router.replace('/(auth)/login');
    }
    return Promise.reject(error);
  }
);

// ─── Auth API ──────────────────────────────────────────────────────────────
export const authApi = {
  login: async (
    email: string,
    password: string
  ): Promise<ApiResponse<{ token: string; user: User; patient?: Patient }>> => {
    const response = await apiClient.post('/auth/login', { email, password });
    return response.data;
  },

  register: async (
    data: RegisterData
  ): Promise<ApiResponse<{ token: string; user: User; patient?: Patient }>> => {
    const response = await apiClient.post('/auth/register', data);
    return response.data;
  },

  getMe: async (): Promise<ApiResponse<{ user: User; patient?: Patient }>> => {
    const response = await apiClient.get('/auth/me');
    return response.data;
  },
};

// ─── Appointments API ──────────────────────────────────────────────────────
export const appointmentsApi = {
  getAll: async (params?: {
    status?: string;
    from?: string;
    to?: string;
  }): Promise<ApiResponse<Appointment[]>> => {
    const response = await apiClient.get('/appointments', { params });
    return response.data;
  },

  getById: async (id: string): Promise<ApiResponse<Appointment>> => {
    const response = await apiClient.get(`/appointments/${id}`);
    return response.data;
  },

  create: async (data: CreateAppointmentData): Promise<ApiResponse<Appointment>> => {
    const response = await apiClient.post('/appointments', data);
    return response.data;
  },

  update: async (
    id: string,
    data: Partial<CreateAppointmentData> & { status?: Appointment['status'] }
  ): Promise<ApiResponse<Appointment>> => {
    const response = await apiClient.put(`/appointments/${id}`, data);
    return response.data;
  },

  cancel: async (id: string): Promise<ApiResponse<Appointment>> => {
    const response = await apiClient.patch(`/appointments/${id}/cancel`);
    return response.data;
  },

  getUpcoming: async (): Promise<ApiResponse<Appointment[]>> => {
    const response = await apiClient.get('/appointments/upcoming');
    return response.data;
  },
};

// ─── Medical History API ───────────────────────────────────────────────────
export const medicalHistoryApi = {
  getAll: async (patientId: string): Promise<ApiResponse<MedicalRecord[]>> => {
    const response = await apiClient.get(`/patients/${patientId}/medical-records`);
    return response.data;
  },

  create: async (
    data: CreateMedicalRecordData
  ): Promise<ApiResponse<MedicalRecord>> => {
    const response = await apiClient.post('/medical-records', data);
    return response.data;
  },

  update: async (
    id: string,
    data: Partial<CreateMedicalRecordData>
  ): Promise<ApiResponse<MedicalRecord>> => {
    const response = await apiClient.put(`/medical-records/${id}`, data);
    return response.data;
  },

  delete: async (id: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.delete(`/medical-records/${id}`);
    return response.data;
  },
};

// ─── Medications API ───────────────────────────────────────────────────────
export const medicationsApi = {
  getAll: async (): Promise<ApiResponse<Medication[]>> => {
    const response = await apiClient.get('/medications');
    return response.data;
  },

  create: async (data: CreateMedicationData): Promise<ApiResponse<Medication>> => {
    const response = await apiClient.post('/medications', data);
    return response.data;
  },

  getTodayReminders: async (): Promise<ApiResponse<Reminder[]>> => {
    const response = await apiClient.get('/medications/reminders/today');
    return response.data;
  },

  markReminderTaken: async (id: string): Promise<ApiResponse<Reminder>> => {
    const response = await apiClient.patch(`/medications/reminders/${id}/taken`);
    return response.data;
  },

  deactivate: async (id: string): Promise<ApiResponse<Medication>> => {
    const response = await apiClient.patch(`/medications/${id}/deactivate`);
    return response.data;
  },
};

// ─── Telemedicine API ──────────────────────────────────────────────────────
export const telemedicineApi = {
  generateToken: async (
    channelName: string,
    uid: number
  ): Promise<ApiResponse<AgoraToken>> => {
    const response = await apiClient.post('/telemedicine/token', { channelName, uid });
    return response.data;
  },

  startCall: async (appointmentId: string): Promise<ApiResponse<AgoraToken>> => {
    const response = await apiClient.post(`/telemedicine/${appointmentId}/start`);
    return response.data;
  },

  endCall: async (appointmentId: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.post(`/telemedicine/${appointmentId}/end`);
    return response.data;
  },
};

// ─── Assistant API ─────────────────────────────────────────────────────────
export const assistantApi = {
  chat: async (
    message: string,
    conversationId?: string,
    patientId?: string
  ): Promise<
    ApiResponse<{
      response: string;
      intent?: string;
      data?: Record<string, unknown>;
      conversationId: string;
    }>
  > => {
    const response = await apiClient.post('/assistant/chat', {
      message,
      conversationId,
      patientId,
    });
    return response.data;
  },

  transcribeAudio: async (
    audioUri: string
  ): Promise<ApiResponse<{ text: string }>> => {
    const formData = new FormData();
    formData.append('audio', {
      uri: audioUri,
      type: 'audio/m4a',
      name: 'recording.m4a',
    } as unknown as Blob);

    const response = await apiClient.post('/assistant/transcribe', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  analyzeEmotion: async (
    imageBase64: string
  ): Promise<ApiResponse<EmotionResult>> => {
    const response = await apiClient.post('/assistant/emotion', { imageBase64 });
    return response.data;
  },
};

export default apiClient;
