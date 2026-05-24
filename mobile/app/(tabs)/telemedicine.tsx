import React, { useEffect, useCallback, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { Text, Card, Button, Chip, Appbar, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { format, differenceInMinutes } from 'date-fns';
import { es } from 'date-fns/locale';
import { useAppointmentsStore } from '../../src/store/appointments.store';
import { telemedicineApi } from '../../src/services/api';
import { Appointment } from '../../src/types';

export default function TelemedicineScreen() {
  const { appointments, fetchAppointments, isLoading } = useAppointmentsStore();
  const [refreshing, setRefreshing] = useState(false);

  const telemedicineAppointments = appointments.filter(
    (apt) => apt.type === 'TELEMEDICINE'
  );

  const upcomingTele = telemedicineAppointments
    .filter(
      (apt) =>
        apt.status !== 'CANCELLED' &&
        apt.status !== 'COMPLETED' &&
        new Date(apt.scheduledAt) >= new Date()
    )
    .sort(
      (a, b) =>
        new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
    );

  const pastTele = telemedicineAppointments
    .filter(
      (apt) =>
        apt.status === 'COMPLETED' ||
        apt.status === 'CANCELLED' ||
        new Date(apt.scheduledAt) < new Date()
    )
    .sort(
      (a, b) =>
        new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime()
    );

  const loadData = useCallback(async () => {
    await fetchAppointments();
  }, [fetchAppointments]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const canJoinCall = (appointment: Appointment): boolean => {
    const now = new Date();
    const scheduledAt = new Date(appointment.scheduledAt);
    const diffMinutes = differenceInMinutes(scheduledAt, now);
    return (
      appointment.status === 'IN_PROGRESS' ||
      (appointment.status === 'CONFIRMED' && diffMinutes <= 15 && diffMinutes >= -30)
    );
  };

  const handleJoinCall = async (appointment: Appointment) => {
    try {
      if (appointment.agoraChannel) {
        router.push(`/telemedicine/${appointment.agoraChannel}`);
      } else {
        // Start call and get channel
        const response = await telemedicineApi.startCall(appointment.id);
        if (response.success) {
          router.push(`/telemedicine/${response.data.channel}`);
        }
      }
    } catch (error) {
      console.error('Error joining call:', error);
    }
  };

  const getTimeUntilCall = (scheduledAt: string): string => {
    const now = new Date();
    const scheduled = new Date(scheduledAt);
    const diff = differenceInMinutes(scheduled, now);

    if (diff < 0) return 'Ha comenzado';
    if (diff === 0) return 'Ahora';
    if (diff < 60) return `En ${diff} min`;
    const hours = Math.floor(diff / 60);
    const mins = diff % 60;
    if (hours < 24)
      return `En ${hours}h ${mins > 0 ? `${mins}m` : ''}`;
    const days = Math.floor(hours / 24);
    return `En ${days} día(s)`;
  };

  const renderUpcomingCard = ({ item }: { item: Appointment }) => {
    const joinable = canJoinCall(item);
    const timeUntil = getTimeUntilCall(item.scheduledAt);

    return (
      <Card style={styles.appointmentCard} elevation={4}>
        <Card.Content>
          <View style={styles.cardHeader}>
            <View style={styles.videoIcon}>
              <Text style={styles.videoIconText}>📹</Text>
            </View>
            <View style={styles.cardInfo}>
              <Text style={styles.doctorName}>
                Dr. {item.doctor?.firstName} {item.doctor?.lastName}
              </Text>
              <Text style={styles.specialty}>{item.doctor?.specialty}</Text>
            </View>
            <Chip
              style={[
                styles.statusChip,
                item.status === 'IN_PROGRESS' && styles.chipInProgress,
                item.status === 'CONFIRMED' && styles.chipConfirmed,
                item.status === 'SCHEDULED' && styles.chipScheduled,
              ]}
              textStyle={styles.chipText}
            >
              {item.status === 'IN_PROGRESS'
                ? 'En Progreso'
                : item.status === 'CONFIRMED'
                ? 'Confirmada'
                : 'Programada'}
            </Chip>
          </View>

          <View style={styles.dateRow}>
            <Text style={styles.dateText}>
              📅{' '}
              {format(
                new Date(item.scheduledAt),
                "EEEE, d 'de' MMMM 'de' yyyy",
                { locale: es }
              )}
            </Text>
          </View>

          <View style={styles.timeRow}>
            <Text style={styles.timeText}>
              🕐{' '}
              {format(new Date(item.scheduledAt), 'HH:mm', { locale: es })} hrs
            </Text>
            <View
              style={[
                styles.countdownBadge,
                joinable && styles.countdownBadgeActive,
              ]}
            >
              <Text
                style={[
                  styles.countdownText,
                  joinable && styles.countdownTextActive,
                ]}
              >
                {timeUntil}
              </Text>
            </View>
          </View>

          {item.notes && (
            <Text style={styles.notesText}>📝 {item.notes}</Text>
          )}

          <Button
            mode="contained"
            onPress={() => handleJoinCall(item)}
            disabled={!joinable}
            buttonColor={joinable ? '#27AE60' : '#BDC3C7'}
            style={styles.joinButton}
            contentStyle={styles.joinButtonContent}
            labelStyle={styles.joinButtonLabel}
            icon="video"
          >
            {joinable ? 'Unirse a la Llamada' : 'Disponible 15 min antes'}
          </Button>
        </Card.Content>
      </Card>
    );
  };

  const renderPastCard = ({ item }: { item: Appointment }) => (
    <TouchableOpacity style={styles.pastCard} activeOpacity={0.7}>
      <View style={styles.pastCardContent}>
        <Text style={styles.pastDoctorName}>
          Dr. {item.doctor?.firstName} {item.doctor?.lastName}
        </Text>
        <Text style={styles.pastDate}>
          {format(new Date(item.scheduledAt), "d 'de' MMM yyyy, HH:mm", {
            locale: es,
          })}
        </Text>
      </View>
      <Chip
        style={[
          styles.pastStatusChip,
          item.status === 'COMPLETED' && styles.chipCompleted,
          item.status === 'CANCELLED' && styles.chipCancelled,
        ]}
        textStyle={styles.pastChipText}
      >
        {item.status === 'COMPLETED' ? 'Completada' : 'Cancelada'}
      </Chip>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Appbar.Header style={styles.appbar}>
        <Appbar.Content title="Telemedicina" titleStyle={styles.appbarTitle} />
      </Appbar.Header>

      {isLoading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4A90D9" />
          <Text style={styles.loadingText}>Cargando...</Text>
        </View>
      ) : (
        <FlatList
          data={[]}
          renderItem={() => null}
          ListHeaderComponent={() => (
            <View style={styles.content}>
              {/* Instructions Banner */}
              <View style={styles.instructionsBanner}>
                <Text style={styles.instructionsTitle}>
                  📹 ¿Cómo funciona la videollamada?
                </Text>
                <View style={styles.instructionStep}>
                  <Text style={styles.stepNumber}>1</Text>
                  <Text style={styles.stepText}>
                    Asegúrese de tener buena conexión a internet
                  </Text>
                </View>
                <View style={styles.instructionStep}>
                  <Text style={styles.stepNumber}>2</Text>
                  <Text style={styles.stepText}>
                    El botón "Unirse" se activa 15 minutos antes de la cita
                  </Text>
                </View>
                <View style={styles.instructionStep}>
                  <Text style={styles.stepNumber}>3</Text>
                  <Text style={styles.stepText}>
                    Permita el acceso a cámara y micrófono cuando se solicite
                  </Text>
                </View>
                <View style={styles.instructionStep}>
                  <Text style={styles.stepNumber}>4</Text>
                  <Text style={styles.stepText}>
                    Esté en un lugar iluminado y tranquilo para la consulta
                  </Text>
                </View>
              </View>

              {/* Upcoming Telemedicine */}
              <Text style={styles.sectionTitle}>
                Próximas Videollamadas ({upcomingTele.length})
              </Text>

              {upcomingTele.length === 0 ? (
                <View style={styles.emptySection}>
                  <Text style={styles.emptyIcon}>📹</Text>
                  <Text style={styles.emptyText}>
                    Sin videollamadas próximas
                  </Text>
                  <Text style={styles.emptySubtext}>
                    Sus citas de telemedicina aparecerán aquí
                  </Text>
                  <Button
                    mode="contained"
                    onPress={() => router.push('/(tabs)/appointments')}
                    buttonColor="#4A90D9"
                    style={styles.scheduleButton}
                    labelStyle={styles.scheduleButtonLabel}
                  >
                    Agendar Videollamada
                  </Button>
                </View>
              ) : (
                upcomingTele.map((item) => (
                  <View key={item.id}>{renderUpcomingCard({ item })}</View>
                ))
              )}

              {/* Past calls */}
              {pastTele.length > 0 && (
                <>
                  <Text style={[styles.sectionTitle, styles.pastSectionTitle]}>
                    Historial de Videollamadas
                  </Text>
                  {pastTele.map((item) => (
                    <View key={item.id}>{renderPastCard({ item })}</View>
                  ))}
                </>
              )}
            </View>
          )}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#4A90D9']}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  appbar: {
    backgroundColor: '#FFFFFF',
    elevation: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#ECF0F1',
  },
  appbarTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 16,
    color: '#7F8C8D',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  instructionsBanner: {
    backgroundColor: '#EBF5FB',
    borderRadius: 16,
    padding: 18,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#D3E8F8',
  },
  instructionsTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 12,
  },
  instructionStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 8,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#4A90D9',
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 24,
  },
  stepText: {
    flex: 1,
    fontSize: 15,
    color: '#555',
    lineHeight: 22,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 14,
  },
  pastSectionTitle: {
    marginTop: 24,
    fontSize: 20,
    color: '#7F8C8D',
  },
  appointmentCard: {
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  videoIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#EBF5FB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoIconText: {
    fontSize: 26,
  },
  cardInfo: {
    flex: 1,
  },
  doctorName: {
    fontSize: 19,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  specialty: {
    fontSize: 14,
    color: '#7F8C8D',
    marginTop: 2,
  },
  statusChip: {
    alignSelf: 'center',
  },
  chipScheduled: {
    backgroundColor: '#FEF9E7',
  },
  chipConfirmed: {
    backgroundColor: '#EAFAF1',
  },
  chipInProgress: {
    backgroundColor: '#EBF5FB',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  dateRow: {
    marginBottom: 6,
  },
  dateText: {
    fontSize: 16,
    color: '#555',
    textTransform: 'capitalize',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  timeText: {
    fontSize: 16,
    color: '#555',
  },
  countdownBadge: {
    backgroundColor: '#ECF0F1',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
  },
  countdownBadgeActive: {
    backgroundColor: '#EAFAF1',
  },
  countdownText: {
    fontSize: 13,
    color: '#95A5A6',
    fontWeight: '600',
  },
  countdownTextActive: {
    color: '#27AE60',
  },
  notesText: {
    fontSize: 14,
    color: '#7F8C8D',
    marginBottom: 10,
  },
  joinButton: {
    borderRadius: 14,
    marginTop: 6,
  },
  joinButtonContent: {
    paddingVertical: 8,
  },
  joinButtonLabel: {
    fontSize: 18,
    fontWeight: '700',
  },
  emptySection: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 10,
  },
  emptyIcon: {
    fontSize: 56,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  emptySubtext: {
    fontSize: 15,
    color: '#7F8C8D',
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  scheduleButton: {
    marginTop: 8,
    borderRadius: 14,
  },
  scheduleButtonLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  pastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#ECF0F1',
  },
  pastCardContent: {
    flex: 1,
  },
  pastDoctorName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#555',
  },
  pastDate: {
    fontSize: 13,
    color: '#95A5A6',
    marginTop: 2,
    textTransform: 'capitalize',
  },
  pastStatusChip: {
    alignSelf: 'center',
  },
  chipCompleted: {
    backgroundColor: '#EAFAF1',
  },
  chipCancelled: {
    backgroundColor: '#FDECEA',
  },
  pastChipText: {
    fontSize: 12,
  },
});
