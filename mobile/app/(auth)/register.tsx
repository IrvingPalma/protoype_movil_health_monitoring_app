import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { Text, TextInput, Button, HelperText, SegmentedButtons } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuthStore } from '../../src/store/auth.store';
import { authApi } from '../../src/services/api';
import * as SecureStore from 'expo-secure-store';

type RoleType = 'PATIENT' | 'CAREGIVER';

interface FormData {
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  phone: string;
  role: RoleType;
}

interface FormErrors {
  email?: string;
  password?: string;
  confirmPassword?: string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  phone?: string;
}

export default function RegisterScreen() {
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [formData, setFormData] = useState<FormData>({
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    phone: '',
    role: 'PATIENT',
  });
  const [errors, setErrors] = useState<FormErrors>({});

  const updateField = (field: keyof FormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validateStep1 = (): boolean => {
    const newErrors: FormErrors = {};
    let valid = true;

    if (!formData.firstName.trim()) {
      newErrors.firstName = 'El nombre es requerido';
      valid = false;
    }
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'El apellido es requerido';
      valid = false;
    }
    if (!formData.dateOfBirth.trim()) {
      newErrors.dateOfBirth = 'La fecha de nacimiento es requerida';
      valid = false;
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(formData.dateOfBirth)) {
      newErrors.dateOfBirth = 'Formato: AAAA-MM-DD (ej. 1955-03-25)';
      valid = false;
    }
    if (formData.phone && !/^\+?[\d\s\-()]{7,15}$/.test(formData.phone)) {
      newErrors.phone = 'Número de teléfono inválido';
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const validateStep2 = (): boolean => {
    const newErrors: FormErrors = {};
    let valid = true;

    if (!formData.email.trim()) {
      newErrors.email = 'El correo electrónico es requerido';
      valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Ingrese un correo electrónico válido';
      valid = false;
    }
    if (!formData.password) {
      newErrors.password = 'La contraseña es requerida';
      valid = false;
    } else if (formData.password.length < 8) {
      newErrors.password = 'La contraseña debe tener al menos 8 caracteres';
      valid = false;
    }
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Confirme su contraseña';
      valid = false;
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Las contraseñas no coinciden';
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const handleNextStep = () => {
    if (validateStep1()) {
      setStep(2);
    }
  };

  const handleRegister = async () => {
    if (!validateStep2()) return;

    setIsLoading(true);
    setGlobalError('');

    try {
      const response = await authApi.register({
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        dateOfBirth: formData.dateOfBirth,
        phone: formData.phone || undefined,
        role: formData.role,
      });

      if (response.success) {
        const { token, user, patient } = response.data;
        await SecureStore.setItemAsync('auth_token', token);
        await SecureStore.setItemAsync('auth_user', JSON.stringify(user));
        if (patient) {
          await SecureStore.setItemAsync('auth_patient', JSON.stringify(patient));
        }
        router.replace('/(tabs)');
      } else {
        setGlobalError(response.message || 'Error al registrarse');
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Error de conexión. Intente de nuevo.';
      setGlobalError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => (step === 2 ? setStep(1) : router.back())}
              style={styles.backButton}
            >
              <Text style={styles.backButtonText}>← Volver</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Crear Cuenta</Text>
            <View style={styles.stepIndicator}>
              <View style={[styles.stepDot, step >= 1 && styles.stepDotActive]} />
              <View style={styles.stepLine} />
              <View style={[styles.stepDot, step >= 2 && styles.stepDotActive]} />
            </View>
            <Text style={styles.stepText}>Paso {step} de 2</Text>
          </View>

          {/* Form */}
          <View style={styles.formCard}>
            {globalError ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{globalError}</Text>
              </View>
            ) : null}

            {step === 1 ? (
              <View>
                <Text style={styles.sectionTitle}>Información Personal</Text>

                {/* Role Selector */}
                <Text style={styles.fieldLabel}>Tipo de usuario</Text>
                <SegmentedButtons
                  value={formData.role}
                  onValueChange={(val) =>
                    setFormData((prev) => ({ ...prev, role: val as RoleType }))
                  }
                  buttons={[
                    { value: 'PATIENT', label: 'Paciente', icon: 'account' },
                    { value: 'CAREGIVER', label: 'Cuidador', icon: 'account-heart' },
                  ]}
                  style={styles.segmentedButtons}
                />

                <View style={styles.inputContainer}>
                  <TextInput
                    label="Nombre(s)"
                    value={formData.firstName}
                    onChangeText={(val) => updateField('firstName', val)}
                    mode="outlined"
                    style={styles.input}
                    contentStyle={styles.inputContent}
                    left={<TextInput.Icon icon="account" size={26} />}
                    error={!!errors.firstName}
                    disabled={isLoading}
                  />
                  {errors.firstName && (
                    <HelperText type="error" style={styles.helperText}>
                      {errors.firstName}
                    </HelperText>
                  )}
                </View>

                <View style={styles.inputContainer}>
                  <TextInput
                    label="Apellido(s)"
                    value={formData.lastName}
                    onChangeText={(val) => updateField('lastName', val)}
                    mode="outlined"
                    style={styles.input}
                    contentStyle={styles.inputContent}
                    left={<TextInput.Icon icon="account" size={26} />}
                    error={!!errors.lastName}
                    disabled={isLoading}
                  />
                  {errors.lastName && (
                    <HelperText type="error" style={styles.helperText}>
                      {errors.lastName}
                    </HelperText>
                  )}
                </View>

                <View style={styles.inputContainer}>
                  <TextInput
                    label="Fecha de Nacimiento (AAAA-MM-DD)"
                    value={formData.dateOfBirth}
                    onChangeText={(val) => updateField('dateOfBirth', val)}
                    mode="outlined"
                    placeholder="1955-03-25"
                    keyboardType="numeric"
                    style={styles.input}
                    contentStyle={styles.inputContent}
                    left={<TextInput.Icon icon="calendar" size={26} />}
                    error={!!errors.dateOfBirth}
                    disabled={isLoading}
                  />
                  {errors.dateOfBirth && (
                    <HelperText type="error" style={styles.helperText}>
                      {errors.dateOfBirth}
                    </HelperText>
                  )}
                </View>

                <View style={styles.inputContainer}>
                  <TextInput
                    label="Teléfono (opcional)"
                    value={formData.phone}
                    onChangeText={(val) => updateField('phone', val)}
                    mode="outlined"
                    keyboardType="phone-pad"
                    style={styles.input}
                    contentStyle={styles.inputContent}
                    left={<TextInput.Icon icon="phone" size={26} />}
                    error={!!errors.phone}
                    disabled={isLoading}
                  />
                  {errors.phone && (
                    <HelperText type="error" style={styles.helperText}>
                      {errors.phone}
                    </HelperText>
                  )}
                </View>

                <Button
                  mode="contained"
                  onPress={handleNextStep}
                  style={styles.actionButton}
                  contentStyle={styles.actionButtonContent}
                  labelStyle={styles.actionButtonLabel}
                  buttonColor="#4A90D9"
                >
                  Siguiente →
                </Button>
              </View>
            ) : (
              <View>
                <Text style={styles.sectionTitle}>Información de Acceso</Text>

                <View style={styles.inputContainer}>
                  <TextInput
                    label="Correo Electrónico"
                    value={formData.email}
                    onChangeText={(val) => updateField('email', val)}
                    mode="outlined"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={styles.input}
                    contentStyle={styles.inputContent}
                    left={<TextInput.Icon icon="email" size={26} />}
                    error={!!errors.email}
                    disabled={isLoading}
                  />
                  {errors.email && (
                    <HelperText type="error" style={styles.helperText}>
                      {errors.email}
                    </HelperText>
                  )}
                </View>

                <View style={styles.inputContainer}>
                  <TextInput
                    label="Contraseña"
                    value={formData.password}
                    onChangeText={(val) => updateField('password', val)}
                    mode="outlined"
                    secureTextEntry
                    style={styles.input}
                    contentStyle={styles.inputContent}
                    left={<TextInput.Icon icon="lock" size={26} />}
                    error={!!errors.password}
                    disabled={isLoading}
                  />
                  {errors.password && (
                    <HelperText type="error" style={styles.helperText}>
                      {errors.password}
                    </HelperText>
                  )}
                </View>

                <View style={styles.inputContainer}>
                  <TextInput
                    label="Confirmar Contraseña"
                    value={formData.confirmPassword}
                    onChangeText={(val) => updateField('confirmPassword', val)}
                    mode="outlined"
                    secureTextEntry
                    style={styles.input}
                    contentStyle={styles.inputContent}
                    left={<TextInput.Icon icon="lock-check" size={26} />}
                    error={!!errors.confirmPassword}
                    disabled={isLoading}
                  />
                  {errors.confirmPassword && (
                    <HelperText type="error" style={styles.helperText}>
                      {errors.confirmPassword}
                    </HelperText>
                  )}
                </View>

                <Button
                  mode="contained"
                  onPress={handleRegister}
                  loading={isLoading}
                  disabled={isLoading}
                  style={styles.actionButton}
                  contentStyle={styles.actionButtonContent}
                  labelStyle={styles.actionButtonLabel}
                  buttonColor="#27AE60"
                >
                  {isLoading ? 'Creando cuenta...' : 'Crear Cuenta'}
                </Button>
              </View>
            )}

            <View style={styles.loginSection}>
              <Text style={styles.loginPrompt}>¿Ya tiene cuenta?</Text>
              <TouchableOpacity
                onPress={() => router.replace('/(auth)/login')}
                style={styles.loginLink}
              >
                <Text style={styles.loginLinkText}>Inicie sesión</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  header: {
    paddingTop: 16,
    paddingBottom: 24,
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  backButtonText: {
    fontSize: 18,
    color: '#4A90D9',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1A1A2E',
    marginBottom: 16,
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  stepDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#BDC3C7',
  },
  stepDotActive: {
    backgroundColor: '#4A90D9',
  },
  stepLine: {
    flex: 1,
    height: 3,
    backgroundColor: '#BDC3C7',
    marginHorizontal: 8,
  },
  stepText: {
    fontSize: 14,
    color: '#7F8C8D',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  errorContainer: {
    backgroundColor: '#FDECEA',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#E74C3C',
  },
  errorText: {
    color: '#E74C3C',
    fontSize: 16,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 20,
  },
  fieldLabel: {
    fontSize: 16,
    color: '#555',
    marginBottom: 8,
    fontWeight: '500',
  },
  segmentedButtons: {
    marginBottom: 20,
  },
  inputContainer: {
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
  },
  inputContent: {
    fontSize: 18,
    paddingVertical: 6,
  },
  helperText: {
    fontSize: 14,
  },
  actionButton: {
    marginTop: 24,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  actionButtonContent: {
    paddingVertical: 10,
  },
  actionButtonLabel: {
    fontSize: 20,
    fontWeight: '700',
  },
  loginSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    gap: 8,
  },
  loginPrompt: {
    fontSize: 16,
    color: '#7F8C8D',
  },
  loginLink: {
    padding: 4,
  },
  loginLinkText: {
    fontSize: 16,
    color: '#4A90D9',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
