import { create } from 'zustand';
import { appointmentsApi } from '../services/api';
import { Appointment, CreateAppointmentData } from '../types';

interface AppointmentsState {
  appointments: Appointment[];
  upcoming: Appointment[];
  isLoading: boolean;
  error: string | null;
}

interface AppointmentsActions {
  fetchAppointments: (params?: { status?: string; from?: string; to?: string }) => Promise<void>;
  fetchUpcoming: () => Promise<void>;
  createAppointment: (data: CreateAppointmentData) => Promise<Appointment>;
  cancelAppointment: (id: string) => Promise<void>;
  updateAppointmentStatus: (id: string, status: Appointment['status']) => Promise<void>;
  clearError: () => void;
}

type AppointmentsStore = AppointmentsState & AppointmentsActions;

export const useAppointmentsStore = create<AppointmentsStore>((set, get) => ({
  appointments: [],
  upcoming: [],
  isLoading: false,
  error: null,

  fetchAppointments: async (params) => {
    set({ isLoading: true, error: null });
    try {
      const response = await appointmentsApi.getAll(params);
      if (response.success) {
        set({ appointments: response.data, isLoading: false });
      } else {
        throw new Error(response.message);
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Error al cargar las citas';
      set({ isLoading: false, error: message });
    }
  },

  fetchUpcoming: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await appointmentsApi.getUpcoming();
      if (response.success) {
        set({ upcoming: response.data, isLoading: false });
      } else {
        throw new Error(response.message);
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Error al cargar las próximas citas';
      set({ isLoading: false, error: message });
    }
  },

  createAppointment: async (data: CreateAppointmentData) => {
    set({ isLoading: true, error: null });
    try {
      const response = await appointmentsApi.create(data);
      if (response.success) {
        const newAppointment = response.data;
        set((state) => ({
          appointments: [newAppointment, ...state.appointments],
          upcoming:
            newAppointment.status !== 'CANCELLED' && newAppointment.status !== 'COMPLETED'
              ? [newAppointment, ...state.upcoming]
              : state.upcoming,
          isLoading: false,
        }));
        return newAppointment;
      } else {
        throw new Error(response.message);
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Error al crear la cita';
      set({ isLoading: false, error: message });
      throw error;
    }
  },

  cancelAppointment: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await appointmentsApi.cancel(id);
      if (response.success) {
        const updatedAppointment = response.data;
        set((state) => ({
          appointments: state.appointments.map((a) =>
            a.id === id ? updatedAppointment : a
          ),
          upcoming: state.upcoming.filter((a) => a.id !== id),
          isLoading: false,
        }));
      } else {
        throw new Error(response.message);
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Error al cancelar la cita';
      set({ isLoading: false, error: message });
      throw error;
    }
  },

  updateAppointmentStatus: async (id: string, status: Appointment['status']) => {
    try {
      const response = await appointmentsApi.update(id, { status });
      if (response.success) {
        const updatedAppointment = response.data;
        set((state) => ({
          appointments: state.appointments.map((a) =>
            a.id === id ? updatedAppointment : a
          ),
          upcoming: state.upcoming.map((a) =>
            a.id === id ? updatedAppointment : a
          ),
        }));
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Error al actualizar la cita';
      set({ error: message });
    }
  },

  clearError: () => set({ error: null }),
}));
