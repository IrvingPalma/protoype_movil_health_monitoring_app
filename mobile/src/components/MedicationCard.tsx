import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Card, Text, Chip } from 'react-native-paper';
import { Medication, Reminder } from '../types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface MedicationCardProps {
  medication: Medication;
  onMarkTaken: (reminderId: string) => void;
  onDeactivate?: (medicationId: string) => void;
}

export function MedicationCard({
  medication,
  onMarkTaken,
  onDeactivate,
}: MedicationCardProps) {
  const todayReminders = medication.reminders.filter((r) => {
    // Filter today's reminders by date
    if (r.takenAt) {
      const takenDate = new Date(r.takenAt);
      const today = new Date();
      return takenDate.toDateString() === today.toDateString();
    }
    return !r.taken;
  });

  const allTaken = todayReminders.length > 0 && todayReminders.every((r) => r.taken);
  const takenCount = todayReminders.filter((r) => r.taken).length;

  // Find next upcoming reminder
  const now = new Date();
  const currentHourMin = now.getHours() * 60 + now.getMinutes();

  const getRemindersUpcoming = (reminders: Reminder[]) => {
    const notTaken = reminders.filter((r) => !r.taken);
    return notTaken.sort((a, b) => {
      const [aH, aM] = a.time.split(':').map(Number);
      const [bH, bM] = b.time.split(':').map(Number);
      return aH * 60 + aM - (bH * 60 + bM);
    });
  };

  const upcomingReminders = getRemindersUpcoming(todayReminders);
  const nextReminder = upcomingReminders.length > 0 ? upcomingReminders[0] : null;

  const isNextReminder = (reminder: Reminder): boolean => {
    if (!nextReminder) return false;
    return reminder.id === nextReminder.id;
  };

  const startDateFormatted = (() => {
    try {
      return format(new Date(medication.startDate), "d 'de' MMM yyyy", { locale: es });
    } catch {
      return medication.startDate;
    }
  })();

  const endDateFormatted = medication.endDate
    ? (() => {
        try {
          return format(new Date(medication.endDate), "d 'de' MMM yyyy", { locale: es });
        } catch {
          return medication.endDate;
        }
      })()
    : null;

  return (
    <Card style={[styles.card, !medication.active && styles.cardInactive]} elevation={3}>
      <Card.Content>
        {/* Header */}
        <View style={styles.cardHeader}>
          <View style={styles.medicationIcon}>
            <Text style={styles.medicationIconText}>💊</Text>
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.medicationName}>{medication.name}</Text>
            <Text style={styles.dosageText}>{medication.dosage}</Text>
          </View>
          {medication.active ? (
            allTaken ? (
              <View style={styles.allTakenBadge}>
                <Text style={styles.allTakenText}>✓ Listo</Text>
              </View>
            ) : (
              <View style={styles.progressBadge}>
                <Text style={styles.progressBadgeText}>
                  {takenCount}/{todayReminders.length}
                </Text>
              </View>
            )
          ) : (
            <Chip style={styles.inactiveChip} textStyle={styles.inactiveChipText}>
              Inactivo
            </Chip>
          )}
        </View>

        {/* Frequency and dates */}
        <View style={styles.detailsRow}>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Frecuencia</Text>
            <Text style={styles.detailValue}>{medication.frequency}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Inicio</Text>
            <Text style={styles.detailValue}>{startDateFormatted}</Text>
          </View>
          {endDateFormatted && (
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Fin</Text>
              <Text style={styles.detailValue}>{endDateFormatted}</Text>
            </View>
          )}
        </View>

        {/* Next reminder highlight */}
        {nextReminder && medication.active && (
          <View style={styles.nextReminderBanner}>
            <Text style={styles.nextReminderIcon}>⏰</Text>
            <Text style={styles.nextReminderText}>
              Próximo recordatorio:{' '}
              <Text style={styles.nextReminderTime}>{nextReminder.time}</Text>
            </Text>
          </View>
        )}

        {/* Today's reminders */}
        {todayReminders.length > 0 && medication.active && (
          <View style={styles.remindersSection}>
            <Text style={styles.remindersSectionTitle}>Hoy</Text>
            {todayReminders.map((reminder) => (
              <View
                key={reminder.id}
                style={[
                  styles.reminderItem,
                  reminder.taken && styles.reminderItemTaken,
                  isNextReminder(reminder) && !reminder.taken && styles.reminderItemNext,
                ]}
              >
                <TouchableOpacity
                  onPress={() => !reminder.taken && onMarkTaken(reminder.id)}
                  disabled={reminder.taken}
                  style={styles.reminderCheckbox}
                >
                  <View
                    style={[
                      styles.checkCircle,
                      reminder.taken && styles.checkCircleTaken,
                      isNextReminder(reminder) && !reminder.taken && styles.checkCircleNext,
                    ]}
                  >
                    {reminder.taken && (
                      <Text style={styles.checkMark}>✓</Text>
                    )}
                  </View>
                </TouchableOpacity>

                <Text
                  style={[
                    styles.reminderTime,
                    reminder.taken && styles.reminderTimeTaken,
                    isNextReminder(reminder) && !reminder.taken && styles.reminderTimeNext,
                  ]}
                >
                  {reminder.time}
                </Text>

                {reminder.taken ? (
                  <Text style={styles.takenLabel}>Tomado ✓</Text>
                ) : isNextReminder(reminder) ? (
                  <TouchableOpacity
                    style={styles.markTakenBtn}
                    onPress={() => onMarkTaken(reminder.id)}
                  >
                    <Text style={styles.markTakenBtnText}>Tomar ahora</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={styles.pendingLabel}>Pendiente</Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Deactivate option */}
        {medication.active && onDeactivate && (
          <TouchableOpacity
            style={styles.deactivateButton}
            onPress={() => onDeactivate(medication.id)}
          >
            <Text style={styles.deactivateButtonText}>Desactivar medicamento</Text>
          </TouchableOpacity>
        )}
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    marginBottom: 12,
  },
  cardInactive: {
    opacity: 0.65,
    backgroundColor: '#F8F9FA',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  medicationIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#EBF5FB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  medicationIconText: {
    fontSize: 28,
  },
  headerInfo: {
    flex: 1,
  },
  medicationName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1A1A2E',
  },
  dosageText: {
    fontSize: 15,
    color: '#7F8C8D',
    marginTop: 2,
  },
  allTakenBadge: {
    backgroundColor: '#EAFAF1',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  allTakenText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#27AE60',
  },
  progressBadge: {
    backgroundColor: '#EBF5FB',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  progressBadgeText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#4A90D9',
  },
  inactiveChip: {
    backgroundColor: '#ECF0F1',
  },
  inactiveChipText: {
    fontSize: 12,
    color: '#7F8C8D',
  },
  detailsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  detailItem: {
    flex: 1,
    minWidth: 100,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#95A5A6',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A2E',
  },
  nextReminderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF9E7',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FAD7A0',
  },
  nextReminderIcon: {
    fontSize: 18,
  },
  nextReminderText: {
    fontSize: 15,
    color: '#555',
  },
  nextReminderTime: {
    fontWeight: '800',
    color: '#D4AC0D',
  },
  remindersSection: {
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 12,
  },
  remindersSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#95A5A6',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  reminderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    marginBottom: 6,
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  reminderItemTaken: {
    opacity: 0.6,
    backgroundColor: '#F0F0F0',
  },
  reminderItemNext: {
    backgroundColor: '#EBF5FB',
    borderColor: '#4A90D9',
  },
  reminderCheckbox: {
    padding: 2,
  },
  checkCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2.5,
    borderColor: '#BDC3C7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkCircleTaken: {
    backgroundColor: '#27AE60',
    borderColor: '#27AE60',
  },
  checkCircleNext: {
    borderColor: '#4A90D9',
  },
  checkMark: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  reminderTime: {
    fontSize: 17,
    fontWeight: '700',
    color: '#555',
    flex: 1,
    fontVariant: ['tabular-nums'],
  },
  reminderTimeTaken: {
    color: '#95A5A6',
    textDecorationLine: 'line-through',
  },
  reminderTimeNext: {
    color: '#4A90D9',
  },
  takenLabel: {
    fontSize: 13,
    color: '#27AE60',
    fontWeight: '700',
  },
  pendingLabel: {
    fontSize: 13,
    color: '#95A5A6',
  },
  markTakenBtn: {
    backgroundColor: '#27AE60',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  markTakenBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  deactivateButton: {
    marginTop: 12,
    paddingVertical: 8,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  deactivateButtonText: {
    fontSize: 14,
    color: '#E74C3C',
    fontWeight: '600',
  },
});
