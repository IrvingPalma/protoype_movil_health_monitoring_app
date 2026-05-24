import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { Text, Card, Button, Surface } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useAuthStore } from '../../src/store/auth.store';
import { useAppointmentsStore } from '../../src/store/appointments.store';
import { useMedicationsStore } from '../../src/store/medications.store';
import { EmotionDetector } from '../../src/components/EmotionDetector';

export default function HomeScreen() {
  const { user, patient, logout } = useAuthStore();
  const { upcoming, fetchUpcoming } = useAppointmentsStore();
  const { todayReminders, fetchTodayReminders } = useMedicationsStore();

  const [refreshing, setRefreshing] = useState(false);
  const [showEmotionDetector, setShowEmotionDetector] = useState(false);
  const [detectedEmotion, setDetectedEmotion] = useState<{
    emotion: string;
    emoji: string;
    description: string;
  } | null>(null);

  const todayDate = format(new Date(), "EEEE, d 'de' MMMM 'de' yyyy", { locale: es });
  const greetingHour = new Date().getHours();
  const greeting =
    greetingHour < 12
      ? 'Buenos días'
      : greetingHour < 18
      ? 'Buenas tardes'
      : 'Buenas noches';

  const firstName = patient?.firstName || user?.email?.split('@')[0] || 'Paciente';

  const pendingReminders = todayReminders.filter((r) => !r.taken).length;
  const takenReminders = todayReminders.filter((r) => r.taken).length;

  const loadData = useCallback(async () => {
    await Promise.all([fetchUpcoming(), fetchTodayReminders()]);
  }, [fetchUpcoming, fetchTodayReminders]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const getNextAppointment = () => {
    if (upcoming.length === 0) return null;
    return upcoming.sort(
      (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
    )[0];
  };

  const nextAppointment = getNextAppointment();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4A90D9']} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.greetingText}>{greeting},</Text>
            <Text style={styles.patientName}>{firstName} 👋</Text>
            <Text style={styles.dateText}>{todayDate}</Text>
          </View>
          <TouchableOpacity onPress={logout} style={styles.logoutButton}>
            <Text style={styles.logoutText}>Salir</Text>
          </TouchableOpacity>
        </View>

        {/* Emotion detected banner */}
        {detectedEmotion && (
          <Surface style={styles.emotionBanner} elevation={2}>
            <Text style={styles.emotionBannerText}>
              {detectedEmotion.emoji} Estado detectado: {detectedEmotion.emotion}
            </Text>
            <Text style={styles.emotionBannerDescription}>
              {detectedEmotion.description}
            </Text>
          </Surface>
        )}

        {/* Summary Cards */}
        <View style={styles.summaryRow}>
          <Card style={[styles.summaryCard, styles.summaryCardBlue]} elevation={4}>
            <Card.Content style={styles.summaryCardContent}>
              <Text style={styles.summaryNumber}>{upcoming.length}</Text>
              <Text style={styles.summaryLabel}>Citas{'\n'}Próximas</Text>
              <Text style={styles.summaryIcon}>📅</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.summaryCard, styles.summaryCardGreen]} elevation={4}>
            <Card.Content style={styles.summaryCardContent}>
              <Text style={styles.summaryNumber}>{pendingReminders}</Text>
              <Text style={styles.summaryLabel}>Medicamentos{'\n'}Pendientes</Text>
              <Text style={styles.summaryIcon}>💊</Text>
            </Card.Content>
          </Card>
        </View>

        {/* Medication progress */}
        {todayReminders.length > 0 && (
          <Card style={styles.progressCard} elevation={3}>
            <Card.Content>
              <Text style={styles.progressTitle}>Progreso de Medicamentos Hoy</Text>
              <View style={styles.progressBarContainer}>
                <View
                  style={[
                    styles.progressBar,
                    {
                      width: `${
                        todayReminders.length > 0
                          ? (takenReminders / todayReminders.length) * 100
                          : 0
                      }%`,
                    },
                  ]}
                />
              </View>
              <Text style={styles.progressText}>
                {takenReminders} de {todayReminders.length} tomados
              </Text>
            </Card.Content>
          </Card>
        )}

        {/* Next Appointment */}
        {nextAppointment && (
          <Card style={styles.nextAppointmentCard} elevation={3}>
            <Card.Content>
              <Text style={styles.nextAppointmentTitle}>Próxima Cita</Text>
              <Text style={styles.nextAppointmentDoctor}>
                Dr. {nextAppointment.doctor?.firstName}{' '}
                {nextAppointment.doctor?.lastName}
              </Text>
              <Text style={styles.nextAppointmentDate}>
                📅{' '}
                {format(new Date(nextAppointment.scheduledAt), "d 'de' MMMM 'a las' HH:mm", {
                  locale: es,
                })}
              </Text>
              <Text style={styles.nextAppointmentType}>
                {nextAppointment.type === 'TELEMEDICINE'
                  ? '📹 Videollamada'
                  : '🏥 Presencial'}
              </Text>
            </Card.Content>
          </Card>
        )}

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Acciones Rápidas</Text>

          <TouchableOpacity
            style={[styles.quickAction, styles.quickActionPrimary]}
            onPress={() => router.push('/assistant')}
            activeOpacity={0.8}
          >
            <Text style={styles.quickActionIcon}>🤖</Text>
            <View style={styles.quickActionText}>
              <Text style={styles.quickActionTitle}>Hablar con Asistente</Text>
              <Text style={styles.quickActionSubtitle}>
                Haga preguntas sobre su salud
              </Text>
            </View>
            <Text style={styles.quickActionArrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickAction, styles.quickActionSecondary]}
            onPress={() => router.push('/(tabs)/appointments')}
            activeOpacity={0.8}
          >
            <Text style={styles.quickActionIcon}>📅</Text>
            <View style={styles.quickActionText}>
              <Text style={styles.quickActionTitle}>Ver Mis Citas</Text>
              <Text style={styles.quickActionSubtitle}>
                {upcoming.length} cita(s) próxima(s)
              </Text>
            </View>
            <Text style={styles.quickActionArrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickAction, styles.quickActionGreen]}
            onPress={() => router.push('/(tabs)/medications')}
            activeOpacity={0.8}
          >
            <Text style={styles.quickActionIcon}>💊</Text>
            <View style={styles.quickActionText}>
              <Text style={styles.quickActionTitle}>Mis Medicamentos</Text>
              <Text style={styles.quickActionSubtitle}>
                {pendingReminders} recordatorio(s) pendiente(s)
              </Text>
            </View>
            <Text style={styles.quickActionArrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickAction, styles.quickActionPurple]}
            onPress={() => setShowEmotionDetector(true)}
            activeOpacity={0.8}
          >
            <Text style={styles.quickActionIcon}>😊</Text>
            <View style={styles.quickActionText}>
              <Text style={styles.quickActionTitle}>¿Cómo me siento hoy?</Text>
              <Text style={styles.quickActionSubtitle}>
                Registro de estado emocional
              </Text>
            </View>
            <Text style={styles.quickActionArrow}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Emergency Contact */}
        <Card style={styles.emergencyCard} elevation={2}>
          <Card.Content>
            <Text style={styles.emergencyTitle}>🚨 En caso de emergencia</Text>
            <Text style={styles.emergencyText}>
              Llame al servicio de emergencias: 911
            </Text>
            <Button
              mode="contained"
              buttonColor="#E74C3C"
              labelStyle={styles.emergencyButtonLabel}
              style={styles.emergencyButton}
              onPress={() => {}}
            >
              Llamar Emergencias
            </Button>
          </Card.Content>
        </Card>
      </ScrollView>

      {/* Emotion Detector Modal */}
      <EmotionDetector
        visible={showEmotionDetector}
        onClose={() => setShowEmotionDetector(false)}
        onEmotionDetected={(result) => {
          setDetectedEmotion(result);
          setShowEmotionDetector(false);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: 20,
    paddingBottom: 24,
  },
  headerLeft: {
    flex: 1,
  },
  greetingText: {
    fontSize: 18,
    color: '#7F8C8D',
  },
  patientName: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A2E',
    marginTop: 2,
  },
  dateText: {
    fontSize: 14,
    color: '#95A5A6',
    marginTop: 4,
    textTransform: 'capitalize',
  },
  logoutButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: '#ECF0F1',
    borderRadius: 20,
  },
  logoutText: {
    fontSize: 14,
    color: '#7F8C8D',
    fontWeight: '600',
  },
  emotionBanner: {
    backgroundColor: '#EBF5FB',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#4A90D9',
  },
  emotionBannerText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  emotionBannerDescription: {
    fontSize: 15,
    color: '#555',
    marginTop: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 16,
  },
  summaryCardBlue: {
    backgroundColor: '#4A90D9',
  },
  summaryCardGreen: {
    backgroundColor: '#27AE60',
  },
  summaryCardContent: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  summaryNumber: {
    fontSize: 40,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  summaryLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 20,
  },
  summaryIcon: {
    fontSize: 28,
    marginTop: 8,
  },
  progressCard: {
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 12,
  },
  progressBarContainer: {
    height: 12,
    backgroundColor: '#ECF0F1',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#27AE60',
    borderRadius: 6,
  },
  progressText: {
    fontSize: 14,
    color: '#7F8C8D',
  },
  nextAppointmentCard: {
    borderRadius: 16,
    backgroundColor: '#EBF5FB',
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#4A90D9',
  },
  nextAppointmentTitle: {
    fontSize: 14,
    color: '#4A90D9',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  nextAppointmentDoctor: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1A1A2E',
  },
  nextAppointmentDate: {
    fontSize: 16,
    color: '#555',
    marginTop: 4,
  },
  nextAppointmentType: {
    fontSize: 15,
    color: '#7F8C8D',
    marginTop: 4,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 14,
  },
  quickAction: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderRadius: 16,
    marginBottom: 10,
    gap: 14,
  },
  quickActionPrimary: {
    backgroundColor: '#EBF5FB',
    borderWidth: 1,
    borderColor: '#D3E8F8',
  },
  quickActionSecondary: {
    backgroundColor: '#FEF9E7',
    borderWidth: 1,
    borderColor: '#FAD7A0',
  },
  quickActionGreen: {
    backgroundColor: '#EAFAF1',
    borderWidth: 1,
    borderColor: '#A9DFBF',
  },
  quickActionPurple: {
    backgroundColor: '#F5EEF8',
    borderWidth: 1,
    borderColor: '#D7BDE2',
  },
  quickActionIcon: {
    fontSize: 32,
  },
  quickActionText: {
    flex: 1,
  },
  quickActionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  quickActionSubtitle: {
    fontSize: 14,
    color: '#7F8C8D',
    marginTop: 2,
  },
  quickActionArrow: {
    fontSize: 28,
    color: '#BDC3C7',
    fontWeight: '300',
  },
  emergencyCard: {
    borderRadius: 16,
    backgroundColor: '#FDEDEC',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#F5B7B1',
  },
  emergencyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#E74C3C',
    marginBottom: 6,
  },
  emergencyText: {
    fontSize: 16,
    color: '#555',
    marginBottom: 12,
  },
  emergencyButton: {
    borderRadius: 12,
  },
  emergencyButtonLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
});
