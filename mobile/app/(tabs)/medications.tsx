import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import {
  Text,
  FAB,
  Portal,
  Modal,
  TextInput,
  Button,
  Appbar,
  ActivityIndicator,
  Checkbox,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMedicationsStore } from '../../src/store/medications.store';
import { MedicationCard } from '../../src/components/MedicationCard';
import { Medication, CreateMedicationData } from '../../src/types';

const REMINDER_TIMES = ['07:00', '09:00', '12:00', '15:00', '18:00', '21:00'];

export default function MedicationsScreen() {
  const {
    medications,
    todayReminders,
    isLoading,
    fetchMedications,
    fetchTodayReminders,
    createMedication,
    markReminderTaken,
  } = useMedicationsStore();

  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

  // Form state
  const [medName, setMedName] = useState('');
  const [medDosage, setMedDosage] = useState('');
  const [medFrequency, setMedFrequency] = useState('');
  const [medStartDate, setMedStartDate] = useState('');
  const [medEndDate, setMedEndDate] = useState('');
  const [selectedTimes, setSelectedTimes] = useState<string[]>([]);

  const takenCount = todayReminders.filter((r) => r.taken).length;
  const totalCount = todayReminders.length;
  const pendingCount = totalCount - takenCount;

  const loadData = useCallback(async () => {
    await Promise.all([fetchMedications(), fetchTodayReminders()]);
  }, [fetchMedications, fetchTodayReminders]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const toggleReminderTime = (time: string) => {
    setSelectedTimes((prev) =>
      prev.includes(time) ? prev.filter((t) => t !== time) : [...prev, time]
    );
  };

  const resetForm = () => {
    setMedName('');
    setMedDosage('');
    setMedFrequency('');
    setMedStartDate('');
    setMedEndDate('');
    setSelectedTimes([]);
    setFormError('');
  };

  const handleAddMedication = async () => {
    setFormError('');

    if (!medName.trim()) {
      setFormError('El nombre del medicamento es requerido');
      return;
    }
    if (!medDosage.trim()) {
      setFormError('La dosis es requerida');
      return;
    }
    if (!medFrequency.trim()) {
      setFormError('La frecuencia es requerida');
      return;
    }
    if (!medStartDate.trim()) {
      setFormError('La fecha de inicio es requerida');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(medStartDate)) {
      setFormError('Formato de fecha inválido (AAAA-MM-DD)');
      return;
    }
    if (selectedTimes.length === 0) {
      setFormError('Seleccione al menos un horario de recordatorio');
      return;
    }

    const data: CreateMedicationData = {
      name: medName.trim(),
      dosage: medDosage.trim(),
      frequency: medFrequency.trim(),
      startDate: medStartDate,
      endDate: medEndDate || undefined,
      reminderTimes: selectedTimes,
    };

    setFormLoading(true);
    try {
      await createMedication(data);
      setShowAddModal(false);
      resetForm();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Error al agregar el medicamento';
      setFormError(message);
    } finally {
      setFormLoading(false);
    }
  };

  const activeMedications = medications.filter((m) => m.active);

  const renderMedication = ({ item }: { item: Medication }) => (
    <MedicationCard
      medication={item}
      onMarkTaken={markReminderTaken}
    />
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Appbar.Header style={styles.appbar}>
        <Appbar.Content title="Mis Medicamentos" titleStyle={styles.appbarTitle} />
      </Appbar.Header>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4A90D9']} />
        }
      >
        {/* Today's Progress */}
        {totalCount > 0 && (
          <View style={styles.progressSection}>
            <Text style={styles.progressTitle}>Recordatorios de Hoy</Text>
            <View style={styles.progressRow}>
              <View style={styles.progressInfo}>
                <Text style={styles.progressFraction}>
                  {takenCount}/{totalCount}
                </Text>
                <Text style={styles.progressLabel}>tomados hoy</Text>
              </View>
              <View style={styles.progressBarWrapper}>
                <View style={styles.progressBarBg}>
                  <View
                    style={[
                      styles.progressBarFill,
                      { width: `${totalCount > 0 ? (takenCount / totalCount) * 100 : 0}%` },
                    ]}
                  />
                </View>
                {pendingCount > 0 && (
                  <Text style={styles.pendingText}>
                    {pendingCount} pendiente(s)
                  </Text>
                )}
                {pendingCount === 0 && totalCount > 0 && (
                  <Text style={styles.allDoneText}>¡Todos tomados! 🎉</Text>
                )}
              </View>
            </View>
          </View>
        )}

        {/* Today's Reminders */}
        {todayReminders.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recordatorios de Hoy</Text>
            {todayReminders.map((reminder) => {
              const medication = medications.find((m) =>
                m.reminders.some((r) => r.id === reminder.id)
              );
              return (
                <View
                  key={reminder.id}
                  style={[
                    styles.reminderRow,
                    reminder.taken && styles.reminderRowTaken,
                  ]}
                >
                  <TouchableOpacity
                    onPress={() => !reminder.taken && markReminderTaken(reminder.id)}
                    disabled={reminder.taken}
                    style={styles.checkboxContainer}
                  >
                    <View
                      style={[
                        styles.checkCircle,
                        reminder.taken && styles.checkCircleTaken,
                      ]}
                    >
                      {reminder.taken && (
                        <Text style={styles.checkMark}>✓</Text>
                      )}
                    </View>
                  </TouchableOpacity>
                  <View style={styles.reminderInfo}>
                    <Text
                      style={[
                        styles.reminderMedName,
                        reminder.taken && styles.textStrikethrough,
                      ]}
                    >
                      {medication?.name || 'Medicamento'}
                    </Text>
                    <Text style={styles.reminderMedDosage}>
                      {medication?.dosage}
                    </Text>
                    <Text style={styles.reminderTime}>🕐 {reminder.time}</Text>
                  </View>
                  {reminder.taken ? (
                    <View style={styles.takenBadge}>
                      <Text style={styles.takenBadgeText}>Tomado ✓</Text>
                    </View>
                  ) : (
                    <Button
                      mode="contained"
                      compact
                      onPress={() => markReminderTaken(reminder.id)}
                      buttonColor="#27AE60"
                      labelStyle={styles.markTakenLabel}
                      style={styles.markTakenButton}
                    >
                      Tomar
                    </Button>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* Active Medications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Medicamentos Activos ({activeMedications.length})
          </Text>
          {isLoading && !refreshing ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#4A90D9" />
            </View>
          ) : activeMedications.length === 0 ? (
            <View style={styles.emptyMeds}>
              <Text style={styles.emptyIcon}>💊</Text>
              <Text style={styles.emptyText}>Sin medicamentos activos</Text>
              <Text style={styles.emptySubtext}>
                Presione + para agregar un medicamento
              </Text>
            </View>
          ) : (
            <FlatList
              data={activeMedications}
              keyExtractor={(item) => item.id}
              renderItem={renderMedication}
              scrollEnabled={false}
            />
          )}
        </View>
      </ScrollView>

      {/* FAB */}
      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => setShowAddModal(true)}
        color="#FFFFFF"
        label="Agregar"
        customSize={56}
      />

      {/* Add Medication Modal */}
      <Portal>
        <Modal
          visible={showAddModal}
          onDismiss={() => {
            setShowAddModal(false);
            resetForm();
          }}
          contentContainerStyle={styles.modalContainer}
        >
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.modalTitle}>Agregar Medicamento</Text>

            {formError ? (
              <View style={styles.formError}>
                <Text style={styles.formErrorText}>{formError}</Text>
              </View>
            ) : null}

            <TextInput
              label="Nombre del Medicamento"
              value={medName}
              onChangeText={setMedName}
              mode="outlined"
              style={styles.formInput}
              contentStyle={styles.formInputContent}
              left={<TextInput.Icon icon="pill" />}
              placeholder="Ej. Metformina"
            />

            <TextInput
              label="Dosis"
              value={medDosage}
              onChangeText={setMedDosage}
              mode="outlined"
              style={styles.formInput}
              contentStyle={styles.formInputContent}
              left={<TextInput.Icon icon="scale" />}
              placeholder="Ej. 500mg"
            />

            <TextInput
              label="Frecuencia"
              value={medFrequency}
              onChangeText={setMedFrequency}
              mode="outlined"
              style={styles.formInput}
              contentStyle={styles.formInputContent}
              left={<TextInput.Icon icon="repeat" />}
              placeholder="Ej. Cada 8 horas"
            />

            <TextInput
              label="Fecha de Inicio (AAAA-MM-DD)"
              value={medStartDate}
              onChangeText={setMedStartDate}
              mode="outlined"
              keyboardType="numeric"
              style={styles.formInput}
              contentStyle={styles.formInputContent}
              left={<TextInput.Icon icon="calendar-start" />}
              placeholder="2025-01-01"
            />

            <TextInput
              label="Fecha de Fin (opcional)"
              value={medEndDate}
              onChangeText={setMedEndDate}
              mode="outlined"
              keyboardType="numeric"
              style={styles.formInput}
              contentStyle={styles.formInputContent}
              left={<TextInput.Icon icon="calendar-end" />}
              placeholder="2025-06-30"
            />

            {/* Reminder Times */}
            <Text style={styles.reminderTimesLabel}>
              Horarios de Recordatorio
            </Text>
            <View style={styles.timesGrid}>
              {REMINDER_TIMES.map((time) => (
                <TouchableOpacity
                  key={time}
                  style={[
                    styles.timeChip,
                    selectedTimes.includes(time) && styles.timeChipSelected,
                  ]}
                  onPress={() => toggleReminderTime(time)}
                >
                  <Text
                    style={[
                      styles.timeChipText,
                      selectedTimes.includes(time) && styles.timeChipTextSelected,
                    ]}
                  >
                    {time}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <Button
                mode="contained"
                onPress={handleAddMedication}
                loading={formLoading}
                disabled={formLoading}
                buttonColor="#4A90D9"
                style={styles.modalActionButton}
                labelStyle={styles.modalActionLabel}
              >
                Agregar Medicamento
              </Button>
              <Button
                mode="text"
                onPress={() => {
                  setShowAddModal(false);
                  resetForm();
                }}
                labelStyle={styles.cancelLabel}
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
    fontSize: 22,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  progressSection: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#ECF0F1',
  },
  progressTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#95A5A6',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  progressInfo: {
    alignItems: 'center',
  },
  progressFraction: {
    fontSize: 28,
    fontWeight: '800',
    color: '#27AE60',
  },
  progressLabel: {
    fontSize: 12,
    color: '#7F8C8D',
  },
  progressBarWrapper: {
    flex: 1,
  },
  progressBarBg: {
    height: 14,
    backgroundColor: '#ECF0F1',
    borderRadius: 7,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#27AE60',
    borderRadius: 7,
  },
  pendingText: {
    fontSize: 13,
    color: '#E74C3C',
    fontWeight: '600',
  },
  allDoneText: {
    fontSize: 14,
    color: '#27AE60',
    fontWeight: '700',
  },
  section: {
    padding: 16,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A2E',
    marginBottom: 14,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  reminderRowTaken: {
    opacity: 0.6,
    backgroundColor: '#F0F0F0',
  },
  checkboxContainer: {
    padding: 4,
  },
  checkCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: '#BDC3C7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkCircleTaken: {
    backgroundColor: '#27AE60',
    borderColor: '#27AE60',
  },
  checkMark: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  reminderInfo: {
    flex: 1,
  },
  reminderMedName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A2E',
  },
  textStrikethrough: {
    textDecorationLine: 'line-through',
    color: '#95A5A6',
  },
  reminderMedDosage: {
    fontSize: 14,
    color: '#7F8C8D',
    marginTop: 2,
  },
  reminderTime: {
    fontSize: 14,
    color: '#4A90D9',
    fontWeight: '600',
    marginTop: 2,
  },
  takenBadge: {
    backgroundColor: '#EAFAF1',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  takenBadgeText: {
    color: '#27AE60',
    fontSize: 13,
    fontWeight: '700',
  },
  markTakenButton: {
    borderRadius: 10,
  },
  markTakenLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  loadingContainer: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyMeds: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A2E',
  },
  emptySubtext: {
    fontSize: 15,
    color: '#7F8C8D',
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    backgroundColor: '#4A90D9',
    borderRadius: 28,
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
  formInput: {
    backgroundColor: '#FFFFFF',
    marginBottom: 12,
  },
  formInputContent: {
    fontSize: 17,
  },
  reminderTimesLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#555',
    marginBottom: 10,
    marginTop: 4,
  },
  timesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  timeChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#ECF0F1',
    backgroundColor: '#FAFAFA',
    minWidth: 80,
    alignItems: 'center',
  },
  timeChipSelected: {
    borderColor: '#4A90D9',
    backgroundColor: '#EBF5FB',
  },
  timeChipText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#7F8C8D',
  },
  timeChipTextSelected: {
    color: '#4A90D9',
  },
  modalActions: {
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
  cancelLabel: {
    fontSize: 16,
    color: '#7F8C8D',
  },
});
