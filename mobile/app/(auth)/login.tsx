import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { Text, TextInput, Button, HelperText } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuthStore } from '../../src/store/auth.store';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const { login, isLoading, error, clearError } = useAuthStore();

  const validateForm = (): boolean => {
    let valid = true;
    setEmailError('');
    setPasswordError('');

    if (!email.trim()) {
      setEmailError('El correo electrónico es requerido');
      valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError('Ingrese un correo electrónico válido');
      valid = false;
    }

    if (!password) {
      setPasswordError('La contraseña es requerida');
      valid = false;
    } else if (password.length < 6) {
      setPasswordError('La contraseña debe tener al menos 6 caracteres');
      valid = false;
    }

    return valid;
  };

  const handleLogin = async () => {
    clearError();
    if (!validateForm()) return;

    try {
      await login(email.trim().toLowerCase(), password);
      router.replace('/(tabs)');
    } catch (_) {
      // error handled by store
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
          {/* Logo Section */}
          <View style={styles.logoSection}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoHeart}>❤</Text>
            </View>
            <Text style={styles.appName}>Salud+</Text>
            <Text style={styles.appSubtitle}>Tu salud, nuestra prioridad</Text>
          </View>

          {/* Form Section */}
          <View style={styles.formSection}>
            <Text style={styles.welcomeText}>Bienvenido</Text>
            <Text style={styles.instructionText}>
              Ingrese sus datos para continuar
            </Text>

            {/* Global error */}
            {error ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {/* Email Input */}
            <View style={styles.inputContainer}>
              <TextInput
                label="Correo Electrónico"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  setEmailError('');
                }}
                mode="outlined"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
                contentStyle={styles.inputContent}
                outlineStyle={styles.inputOutline}
                left={<TextInput.Icon icon="email" size={28} />}
                error={!!emailError}
                disabled={isLoading}
              />
              {emailError ? (
                <HelperText type="error" style={styles.helperText}>
                  {emailError}
                </HelperText>
              ) : null}
            </View>

            {/* Password Input */}
            <View style={styles.inputContainer}>
              <TextInput
                label="Contraseña"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setPasswordError('');
                }}
                mode="outlined"
                secureTextEntry={!showPassword}
                style={styles.input}
                contentStyle={styles.inputContent}
                outlineStyle={styles.inputOutline}
                left={<TextInput.Icon icon="lock" size={28} />}
                right={
                  <TextInput.Icon
                    icon={showPassword ? 'eye-off' : 'eye'}
                    size={28}
                    onPress={() => setShowPassword(!showPassword)}
                  />
                }
                error={!!passwordError}
                disabled={isLoading}
              />
              {passwordError ? (
                <HelperText type="error" style={styles.helperText}>
                  {passwordError}
                </HelperText>
              ) : null}
            </View>

            {/* Login Button */}
            <Button
              mode="contained"
              onPress={handleLogin}
              loading={isLoading}
              disabled={isLoading}
              style={styles.loginButton}
              contentStyle={styles.loginButtonContent}
              labelStyle={styles.loginButtonLabel}
              buttonColor="#4A90D9"
            >
              {isLoading ? 'Ingresando...' : 'Iniciar Sesión'}
            </Button>

            {/* Register Link */}
            <View style={styles.registerSection}>
              <Text style={styles.registerPrompt}>¿No tiene cuenta?</Text>
              <TouchableOpacity
                onPress={() => router.push('/(auth)/register')}
                style={styles.registerLink}
                disabled={isLoading}
              >
                <Text style={styles.registerLinkText}>Regístrese aquí</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Help Text */}
          <View style={styles.helpSection}>
            <Text style={styles.helpText}>
              ¿Necesita ayuda? Llame al 📞 1-800-SALUD+
            </Text>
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
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  logoSection: {
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 32,
  },
  logoCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#4A90D9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#4A90D9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  logoHeart: {
    fontSize: 52,
    color: '#FFFFFF',
  },
  appName: {
    fontSize: 40,
    fontWeight: '800',
    color: '#4A90D9',
    letterSpacing: 1,
  },
  appSubtitle: {
    fontSize: 16,
    color: '#7F8C8D',
    marginTop: 4,
  },
  formSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 6,
  },
  instructionText: {
    fontSize: 16,
    color: '#7F8C8D',
    marginBottom: 24,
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
  inputContainer: {
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    fontSize: 18,
  },
  inputContent: {
    fontSize: 18,
    paddingVertical: 8,
  },
  inputOutline: {
    borderRadius: 12,
    borderWidth: 2,
  },
  helperText: {
    fontSize: 14,
  },
  loginButton: {
    marginTop: 24,
    borderRadius: 14,
    shadowColor: '#4A90D9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  loginButtonContent: {
    paddingVertical: 10,
  },
  loginButtonLabel: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  registerSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    gap: 8,
  },
  registerPrompt: {
    fontSize: 16,
    color: '#7F8C8D',
  },
  registerLink: {
    padding: 4,
  },
  registerLinkText: {
    fontSize: 16,
    color: '#4A90D9',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  helpSection: {
    alignItems: 'center',
    marginTop: 32,
  },
  helpText: {
    fontSize: 14,
    color: '#95A5A6',
    textAlign: 'center',
  },
});
