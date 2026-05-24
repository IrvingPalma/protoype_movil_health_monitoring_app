import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { authApi } from '../services/api';
import { User, Patient } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  patient: Patient | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
}

interface AuthActions {
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  loadStoredAuth: () => Promise<void>;
  updatePatient: (patient: Patient) => void;
  clearError: () => void;
}

type AuthStore = AuthState & AuthActions;

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  token: null,
  patient: null,
  isLoading: false,
  isAuthenticated: false,
  error: null,

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authApi.login(email, password);

      if (!response.success) {
        throw new Error(response.message || 'Error al iniciar sesión');
      }

      const { token, user, patient } = response.data;

      // Persist to SecureStore
      await SecureStore.setItemAsync('auth_token', token);
      await SecureStore.setItemAsync('auth_user', JSON.stringify(user));
      if (patient) {
        await SecureStore.setItemAsync('auth_patient', JSON.stringify(patient));
      }

      set({
        user,
        token,
        patient: patient || null,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Error de conexión. Verifique su internet.';
      set({ isLoading: false, error: message, isAuthenticated: false });
      throw error;
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await SecureStore.deleteItemAsync('auth_token');
      await SecureStore.deleteItemAsync('auth_user');
      await SecureStore.deleteItemAsync('auth_patient');
    } catch (error) {
      console.error('Error clearing secure store:', error);
    } finally {
      set({
        user: null,
        token: null,
        patient: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
    }
  },

  loadStoredAuth: async () => {
    set({ isLoading: true });
    try {
      const token = await SecureStore.getItemAsync('auth_token');
      const userJson = await SecureStore.getItemAsync('auth_user');
      const patientJson = await SecureStore.getItemAsync('auth_patient');

      if (token && userJson) {
        const user: User = JSON.parse(userJson);
        const patient: Patient | null = patientJson ? JSON.parse(patientJson) : null;

        // Verify token is still valid by fetching current user
        try {
          const meResponse = await authApi.getMe();
          if (meResponse.success) {
            set({
              user: meResponse.data.user,
              token,
              patient: meResponse.data.patient || patient,
              isAuthenticated: true,
              isLoading: false,
            });
            return;
          }
        } catch (_) {
          // Token invalid — clear and fall through
          await SecureStore.deleteItemAsync('auth_token');
          await SecureStore.deleteItemAsync('auth_user');
          await SecureStore.deleteItemAsync('auth_patient');
        }
      }

      set({ isAuthenticated: false, isLoading: false });
    } catch (error) {
      console.error('Error loading stored auth:', error);
      set({ isAuthenticated: false, isLoading: false });
    }
  },

  updatePatient: (patient: Patient) => {
    SecureStore.setItemAsync('auth_patient', JSON.stringify(patient)).catch(
      console.error
    );
    set({ patient });
  },

  clearError: () => set({ error: null }),
}));

// Selector helpers
export const selectUser = (state: AuthStore) => state.user;
export const selectPatient = (state: AuthStore) => state.patient;
export const selectIsAuthenticated = (state: AuthStore) => state.isAuthenticated;
export const selectIsLoading = (state: AuthStore) => state.isLoading;
export const selectAuthError = (state: AuthStore) => state.error;
