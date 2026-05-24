import { create } from 'zustand';
import { medicationsApi } from '../services/api';
import { Medication, Reminder, CreateMedicationData } from '../types';

interface MedicationsState {
  medications: Medication[];
  todayReminders: Reminder[];
  isLoading: boolean;
  error: string | null;
}

interface MedicationsActions {
  fetchMedications: () => Promise<void>;
  fetchTodayReminders: () => Promise<void>;
  createMedication: (data: CreateMedicationData) => Promise<Medication>;
  markReminderTaken: (id: string) => Promise<void>;
  deactivateMedication: (id: string) => Promise<void>;
  clearError: () => void;
}

type MedicationsStore = MedicationsState & MedicationsActions;

export const useMedicationsStore = create<MedicationsStore>((set) => ({
  medications: [],
  todayReminders: [],
  isLoading: false,
  error: null,

  fetchMedications: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await medicationsApi.getAll();
      if (response.success) {
        set({ medications: response.data, isLoading: false });
      } else {
        throw new Error(response.message);
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Error al cargar los medicamentos';
      set({ isLoading: false, error: message });
    }
  },

  fetchTodayReminders: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await medicationsApi.getTodayReminders();
      if (response.success) {
        set({ todayReminders: response.data, isLoading: false });
      } else {
        throw new Error(response.message);
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Error al cargar los recordatorios de hoy';
      set({ isLoading: false, error: message });
    }
  },

  createMedication: async (data: CreateMedicationData) => {
    set({ isLoading: true, error: null });
    try {
      const response = await medicationsApi.create(data);
      if (response.success) {
        const newMedication = response.data;
        set((state) => ({
          medications: [newMedication, ...state.medications],
          isLoading: false,
        }));
        return newMedication;
      } else {
        throw new Error(response.message);
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Error al crear el medicamento';
      set({ isLoading: false, error: message });
      throw error;
    }
  },

  markReminderTaken: async (id: string) => {
    try {
      const response = await medicationsApi.markReminderTaken(id);
      if (response.success) {
        const updatedReminder = response.data;
        set((state) => ({
          todayReminders: state.todayReminders.map((r) =>
            r.id === id ? updatedReminder : r
          ),
          // Also update reminders inside medication objects
          medications: state.medications.map((med) => ({
            ...med,
            reminders: med.reminders.map((r) =>
              r.id === id ? updatedReminder : r
            ),
          })),
        }));
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Error al marcar el recordatorio como tomado';
      set({ error: message });
    }
  },

  deactivateMedication: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await medicationsApi.deactivate(id);
      if (response.success) {
        set((state) => ({
          medications: state.medications.map((m) =>
            m.id === id ? { ...m, active: false } : m
          ),
          isLoading: false,
        }));
      } else {
        throw new Error(response.message);
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Error al desactivar el medicamento';
      set({ isLoading: false, error: message });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
}));
