import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider, MD3LightTheme } from 'react-native-paper';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { useAuthStore } from '../src/store/auth.store';
import apiClient from '../src/services/api';

// ─── Custom elderly-friendly theme ────────────────────────────────────────
const elderlyTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#4A90D9',
    onPrimary: '#FFFFFF',
    primaryContainer: '#D3E8F8',
    secondary: '#27AE60',
    onSecondary: '#FFFFFF',
    error: '#E74C3C',
    onError: '#FFFFFF',
    background: '#F5F7FA',
    surface: '#FFFFFF',
    onSurface: '#1A1A2E',
    outline: '#BDC3C7',
  },
  fonts: {
    ...MD3LightTheme.fonts,
    bodyLarge: {
      ...MD3LightTheme.fonts.bodyLarge,
      fontSize: 18,
      lineHeight: 26,
    },
    bodyMedium: {
      ...MD3LightTheme.fonts.bodyMedium,
      fontSize: 16,
      lineHeight: 24,
    },
    titleLarge: {
      ...MD3LightTheme.fonts.titleLarge,
      fontSize: 24,
      fontWeight: '700' as const,
    },
    titleMedium: {
      ...MD3LightTheme.fonts.titleMedium,
      fontSize: 20,
      fontWeight: '600' as const,
    },
    labelLarge: {
      ...MD3LightTheme.fonts.labelLarge,
      fontSize: 16,
    },
  },
};

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

async function registerForPushNotifications(): Promise<string | null> {
  if (!Device.isDevice) {
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.warn('Push notification permission not granted');
    return null;
  }

  try {
    const token = (await Notifications.getExpoPushTokenAsync()).data;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('medications', {
        name: 'Recordatorios de Medicamentos',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#4A90D9',
      });

      await Notifications.setNotificationChannelAsync('appointments', {
        name: 'Recordatorios de Citas',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#4A90D9',
      });
    }

    return token;
  } catch (error) {
    console.error('Error getting push token:', error);
    return null;
  }
}

export default function RootLayout() {
  const { loadStoredAuth, isAuthenticated, isLoading } = useAuthStore();

  useEffect(() => {
    const initApp = async () => {
      await loadStoredAuth();

      // Register for push notifications
      const pushToken = await registerForPushNotifications();
      if (pushToken) {
        try {
          await apiClient.post('/notifications/register-token', {
            token: pushToken,
            platform: Platform.OS,
          });
        } catch (_) {
          // Non-critical; don't block app start
        }
      }
    };

    initApp();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        router.replace('/(tabs)');
      } else {
        router.replace('/(auth)/login');
      }
    }
  }, [isAuthenticated, isLoading]);

  // Notification listeners
  useEffect(() => {
    const subscription = Notifications.addNotificationReceivedListener((notification) => {
      console.log('Notification received:', notification);
    });

    const responseSubscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data;
        if (data?.type === 'appointment' && data?.appointmentId) {
          router.push('/(tabs)/appointments');
        } else if (data?.type === 'medication') {
          router.push('/(tabs)/medications');
        }
      }
    );

    return () => {
      subscription.remove();
      responseSubscription.remove();
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PaperProvider theme={elderlyTheme}>
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="assistant"
              options={{
                headerShown: true,
                title: 'Asistente de Salud',
                presentation: 'modal',
              }}
            />
            <Stack.Screen
              name="telemedicine/[channelId]"
              options={{
                headerShown: false,
                presentation: 'fullScreenModal',
              }}
            />
          </Stack>
        </PaperProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
