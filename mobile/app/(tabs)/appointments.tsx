import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import {
  Text,
  Button,
  Portal,
  Modal,
  TextInput,
  SegmentedButtons,
  ActivityIndicator,
  Appbar,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useAppointmentsStore } from '../../src/store/appointments.store';
import { AppointmentCard } from '../../src/components/AppointmentCard';
import { Appointment, CreateAppointmentData } from '../../src/types';

const MOCK_DOCTORS = [
  { id: 'd1', firstName: 'Carlos', lastName: 'Ramírez', specialty: 'Cardiología' },
  { id: 'd2', firstName: 'María', lastName: 'González', specialty: 'Medicina General' },
  { id: 'd3', firstName: 'Jorge', lastName: 'López', specialty: 'Neurología' },
  { id: 'd4', firstName: 'Ana', lastName: 'Martínez', specialty: 'Geriatría' },
];

type FilterType = 'upcoming' | 'past' | 'all';

export default function AppointmentsScreen() {
  const { appointments, fetchAppointments, createAppointment, cancelAppointment, isLoading } =
    useAppointmentsStore();

  const [filter, setFilter] = useState<FilterType>('upcoming');
  const [refreshing, setRefreshing] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

  // New appointment form state
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentTime, setAppointmentTime] = useState('');
  const [appointmentType, setAppointmentType] = useState<'IN_PERSON' | 'TELEMEDICINE'>('IN_PERSON');
  const [appointmentNotes, setAppointmentNotes] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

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

  const filteredAppointments = appointments.filter((apt) => {
    const now = new Date();
    const aptDate = new Date(apt.scheduledAt);
    if (filter === 'upcoming') {
      return (
        aptDate >= now &&
        apt.status !== 'CANCELLED' &&
        apt.status !== 'COMPLETED'
      );
    } else if (filter === 'past') {
      return aptDate < now || apt.status === 'COMPLETED' || apt.status === 'CANCELLED';
    }
    return true;
  });

  const handleTapAppointment = (apt: Appointment) => {
    setSelectedAppointment(apt);
    setShowDetailModal(true);
  };

  const handleCancelAppointment = (id: string) => {
    Alert.alert(
      'Cancelar Cita',
      '¿Está seguro que desea cancelar esta cita?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Sí, cancelar',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelAppointment(id);
              setShowDetailModal(false);
            } catch (_) {
              Alert.alert('Error', 'No se pudo cancelar la cita');
            }
          },
        },
      ]
    );
  };

  const handleJoinCall = (channelId: string) => {
    setShowDetailModal(false);
    router.push(`/telemedicine/${channelId}`);
  };

  const resetNewForm = () => {
    setSelectedDoctorId('');
    setAppointmentDate('');
    setAppointmentTime('');
    setAppointmentType('IN_PERSON');
    setAppointmentNotes('');
    setFormError('');
  };

  const handleCreateAppointment = async () => {
    setFormError('');

    if (!selectedDoctorId) {
      setFormError('Seleccione un médico');
      return;
    }
    if (!appointmentDate) {
      setFormError('Ingrese la fecha de la cita');
      return;
    }
    if (!appointmentTime) {
      setFormError('Ingrese la hora de la cita');
      return;
    }

    const dateTimeStr = `${appointmentDate}T${appointmentTime}:00`;
    const scheduledAt = new Date(dateTimeStr);
    if (isNaN(scheduledAt.getTime())) {
      setFormError('Fecha u hora inválida. Use formato AAAA-MM-DD y HH:MM');
      return;
    }
    if (scheduledAt <= new Date()) {
      setFormError('La cita debe ser en una fecha futura');
      return;
    }

    const data: CreateAppointmentData = {
      doctorId: selectedDoctorId,
      scheduledAt: scheduledAt.toISOString(),
      type: appointmentType,
      notes: appointmentNotes || undefined,
    };

    setFormLoading(true);
    try {
      await createAppointment(data);
      setShowNewModal(false);
      resetNewForm();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Error al crear la cita';
      setFormError(message);
    } finally {
      setFormLoading(false);
    }
  };

  const renderAppointmentCard = ({ item }: { item: Appointment }) => (
    <AppointmentCard
      appointment={item}
      onPress={() => handleTapAppointment(item)}
      onCancel={() => handleCancelAppointment(item.id)}
    />
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>📅</Text>
      <Text style={styles.emptyTitle}>Sin citas</Text>
      <Text style={styles.emptySubtitle}>
        {filter === 'upcoming'
          ? 'No tiene citas próximas programadas'
          : filter === 'past'
          ? 'No tiene historial de citas'
          : 'No tiene citas registradas'}
      </Text>
      {filter === 'upcoming' && (
        <Button
          mode="contained"
          onPress={() => setShowNewModal(true)}
          style={styles.emptyButton}
          buttonColor="#4A90D9"
          labelStyle={styles.emptyButtonLabel}
        >
          Agendar Cita
        </Button>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Appbar.Header style={styles.appbar}>
        <Appbar.Content title="Mis Citas" titleStyle={styles.appbarTitle} />
        <Appbar.Action
          icon="plus-circle"
          size={32}
          onPress={() => setShowNewModal(true)}
          color="#4A90D9"
        />
      </Appbar.Header>

      {/* Filter tabs */}
      <View style={styles.filterContainer}>
        <SegmentedButtons
          value={filter}
          onValueChange={(val) => setFilter(val as FilterType)}
          buttons={[
            { value: 'upcoming', label: 'Próximas' },
            { value: 'past', label: 'Pasadas' },
            { value: 'all', label: 'Todas' },
          ]}
          style={styles.segmentedButtons}
        />
      </View>

      {isLoading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4A90D9" />
          <Text style={styles.loadingText}>Cargando citas...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredAppointments}
          keyExtractor={(item) => item.id}
          renderItem={renderAppointmentCard}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4A90D9']} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Appointment Detail Modal */}
      <Portal>
        <Modal
          visible={showDetailModal}
          onDismiss={() => setShowDetailModal(false)}
          contentContainerStyle={styles.modalContainer}
        >
          {selectedAppointment && (
            <ScrollView>
              <Text style={styles.modalTitle}>Detalle de Cita</Text>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Médico</Text>
                <Text style={styles.detailValue}>
                  Dr. {selectedAppointment.doctor?.firstName}{' '}
                  {selectedAppointment.doctor?.lastName}
                </Text>
                <Text style={styles.detailSubValue}>
                  {selectedAppointment.doctor?.specialty}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Fecha y Hora</Text>
                <Text style={styles.detailValue}>
                  {format(
                    new Date(selectedAppointment.scheduledAt),
                    "EEEE, d 'de' MMMM 'de' yyyy",
                    { locale: es }
                  )}
                </Text>
                <Text style={styles.detailSubValue}>
                  {format(new Date(selectedAppointment.scheduledAt), 'HH:mm', {
                    locale: es,
                  })}{' '}
                  hrs
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Tipo</Text>
                <Text style={styles.detailValue}>
                  {selectedAppointment.type === 'TELEMEDICINE'
                    ? '📹 Videollamada'
                    : '🏥 Presencial'}
                </Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Estado</Text>
                <Text
                  style={[
                    styles.detailValue,
                    {
                      color:
                        selectedAppointment.status === 'CONFIRMED'
                          ? '#27AE60'
                          : selectedAppointment.status === 'CANCELLED'
                          ? '#E74C3C'
                          : '#4A90D9',
                    },
                  ]}
                >
                  {selectedAppointment.status === 'SCHEDULED'
                    ? 'Programada'
                    : selectedAppointment.status === 'CONFIRMED'
                    ? 'Confirmada'
                    : selectedAppointment.status === 'IN_PROGRESS'
                    ? 'En Progreso'
                    : selectedAppointment.status === 'COMPLETED'
                    ? 'Completada'
                    : 'Cancelada'}
                </Text>
              </View>

              {selectedAppointment.notes && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Notas</Text>
                  <Text style={styles.detailValue}>{selectedAppointment.notes}</Text>
                </View>
              )}

              <View style={styles.modalActions}>
                {selectedAppointment.type === 'TELEMEDICINE' &&
                  (selectedAppointment.status === 'IN_PROGRESS' ||
                    selectedAppointment.status === 'CONFIRMED') &&
                  selectedAppointment.agoraChannel && (
                    <Button
                      mode="contained"
                      onPress={() =>
                        handleJoinCall(selectedAppointment.agoraChannel!)
                      }
                      buttonColor="#27AE60"
                      style={styles.modalActionButton}
                      labelStyle={styles.modalActionLabel}
                      icon="video"
                    >
                      Unirse a la Videollamada
                    </Button>
                  )}

                {selectedAppointment.status !== 'CANCELLED' &&
                  selectedAppointment.status !== 'COMPLETED' && (
                    <Button
                      mode="outlined"
                      onPress={() => handleCancelAppointment(selectedAppointment.id)}
                      textColor="#E74C3C"
                      style={[styles.modalActionButton, styles.cancelButton]}
                      labelStyle={styles.cancelButtonLabel}
                    >
                      Cancelar Cita
                    </Button>
                  )}

                <Button
                  mode="text"
                  onPress={() => setShowDetailModal(false)}
                  style={styles.modalActionButton}
                  labelStyle={styles.closeButtonLabel}
                >
                  Cerrar
                </Button>
              </View>
            </ScrollView>
          )}
        </Modal>
      </Portal>

      {/* New Appointment Modal */}
      <Portal>
        <Modal
          visible={showNewModal}
          onDismiss={() => {
            setShowNewModal(false);
            resetNewForm();
          }}
          contentContainerStyle={styles.modalContainer}
        >
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.modalTitle}>Nueva Cita</Text>

            {formError ? (
              <View style={styles.formError}>
                <Text style={styles.formErrorText}>{formError}</Text>
              </View>
            ) : null}

            <Text style={styles.fieldLabel}>Seleccione el Médico</Text>
            {MOCK_DOCTORS.map((doctor) => (
              <TouchableOpacity
                key={doctor.id}
                style={[
                  styles.doctorOption,
                  selectedDoctorId === doctor.id && styles.doctorOptionSelected,
                ]}
                onPress={() => setSelectedDoctorId(doctor.id)}
              >
                <Text style={styles.doctorName}>
                  Dr. {doctor.firstName} {doctor.lastName}
                </Text>
                <Text style={styles.doctorSpecialty}>{doctor.specialty}</Text>
              </TouchableOpacity>
            ))}

            <TextInput
              label="Fecha (AAAA-MM-DD)"
              value={appointmentDate}
              onChangeText={setAppointmentDate}
              mode="outlined"
              placeholder="2025-12-15"
              keyboardType="numeric"
              style={styles.formInput}
              contentStyle={styles.formInputContent}
              left={<TextInput.Icon icon="calendar" />}
            />

            <TextInput
              label="Hora (HH:MM)"
              value={appointmentTime}
              onChangeText={setAppointmentTime}
              mode="outlined"
              placeholder="10:30"
              keyboardType="numeric"
              style={styles.formInput}
              contentStyle={styles.formInputContent}
              left={<TextInput.Icon icon="clock" />}
            />

            <Text style={styles.fieldLabel}>Tipo de Cita</Text>
            <SegmentedButtons
              value={appointmentType}
              onValueChange={(val) =>
                setAppointmentType(val as 'IN_PERSON' | 'TELEMEDICINE')
              }
              buttons={[
                { value: 'IN_PERSON', label: '🏥 Presencial' },
                { value: 'TELEMEDICINE', label: '📹 Videollamada' },
              ]}
              style={styles.typeSegmented}
            />

            <TextInput
              label="Notas (opcional)"
              value={appointmentNotes}
              onChangeText={setAppointmentNotes}
              mode="outlined"
              multiline
              numberOfLines={3}
              style={styles.formInput}
              contentStyle={styles.formInputContent}
              left={<TextInput.Icon icon="note-text" />}
            />

            <View style={styles.modalActions}>
              <Button
                mode="contained"
                onPress={handleCreateAppointment}
                loading={formLoading}
                disabled={formLoading}
                buttonColor="#4A90D9"
                style={styles.modalActionButton}
                labelStyle={styles.modalActionLabel}
              >
                Agendar Cita
              </Button>
              <Button
                mode="text"
                onPress={() => {
                  setShowNewModal(false);
                  resetNewForm();
                }}
                style={styles.modalActionButton}
                labelStyle={styles.closeButtonLabel}
              >
                Cancelar
              </Button>
            </View>
          </ScrollView>
        </Modal>
      </Portal>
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
  filterContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#ECF0F1',
  },
  segmentedButtons: {
    borderRadius: 10,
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
  listContent: {
    padding: 16,
    paddingBottom: 32,
    flexGrow: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  emptyIcon: {
    fontSize: 64,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#7F8C8D',
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  emptyButton: {
    marginTop: 8,
    borderRadius: 12,
  },
  emptyButtonLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    margin: 20,
    borderRadius: 20,
    padding: 24,
    maxHeight: '90%',
  },
  modalTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1A1A2E',
    marginBottom: 20,
  },
  detailRow: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#95A5A6',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A2E',
  },
  detailSubValue: {
    fontSize: 15,
    color: '#7F8C8D',
    marginTop: 2,
  },
  modalActions: {
    marginTop: 16,
    gap: 10,
  },
  modalActionButton: {
    borderRadius: 12,
  },
  modalActionLabel: {
    fontSize: 18,
    fontWeight: '700',
    paddingVertical: 4,
  },
  cancelButton: {
    borderColor: '#E74C3C',
  },
  cancelButtonLabel: {
    fontSize: 16,
    color: '#E74C3C',
  },
  closeButtonLabel: {
    fontSize: 16,
    color: '#7F8C8D',
  },
  formError: {
    backgroundColor: '#FDECEA',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#E74C3C',
  },
  formErrorText: {
    color: '#E74C3C',
    fontSize: 15,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#555',
    marginBottom: 8,
    marginTop: 8,
  },
  doctorOption: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ECF0F1',
    marginBottom: 8,
    backgroundColor: '#FAFAFA',
  },
  doctorOptionSelected: {
    borderColor: '#4A90D9',
    backgroundColor: '#EBF5FB',
  },
  doctorName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  doctorSpecialty: {
    fontSize: 14,
    color: '#7F8C8D',
    marginTop: 2,
  },
  formInput: {
    backgroundColor: '#FFFFFF',
    marginBottom: 12,
  },
  formInputContent: {
    fontSize: 17,
  },
  typeSegmented: {
    marginBottom: 16,
  },
});
