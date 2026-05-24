import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Card, Chip, Text } from 'react-native-paper';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Appointment } from '../types';

interface AppointmentCardProps {
  appointment: Appointment;
  onPress: () => void;
  onCancel?: () => void;
}

const STATUS_LABELS: Record<Appointment['status'], string> = {
  SCHEDULED: 'Programada',
  CONFIRMED: 'Confirmada',
  IN_PROGRESS: 'En Progreso',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
};

const STATUS_COLORS: Record<Appointment['status'], string> = {
  SCHEDULED: '#FEF9E7',
  CONFIRMED: '#EAFAF1',
  IN_PROGRESS: '#EBF5FB',
  COMPLETED: '#F0F3F4',
  CANCELLED: '#FDECEA',
};

const STATUS_TEXT_COLORS: Record<Appointment['status'], string> = {
  SCHEDULED: '#D4AC0D',
  CONFIRMED: '#27AE60',
  IN_PROGRESS: '#4A90D9',
  COMPLETED: '#7F8C8D',
  CANCELLED: '#E74C3C',
};

export function AppointmentCard({ appointment, onPress, onCancel }: AppointmentCardProps) {
  const isTelemedicine = appointment.type === 'TELEMEDICINE';
  const isCancelled = appointment.status === 'CANCELLED';
  const isCompleted = appointment.status === 'COMPLETED';

  const scheduledDate = new Date(appointment.scheduledAt);
  const formattedDate = format(scheduledDate, "EEEE, d 'de' MMMM", { locale: es });
  const formattedTime = format(scheduledDate, 'HH:mm', { locale: es });
  const formattedYear = format(scheduledDate, 'yyyy');

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75} style={styles.wrapper}>
      <Card
        style={[styles.card, isCancelled && styles.cardCancelled]}
        elevation={3}
      >
        <Card.Content style={styles.content}>
          {/* Top row: type badge + status chip */}
          <View style={styles.topRow}>
            <View
              style={[
                styles.typeBadge,
                isTelemedicine ? styles.typeBadgeTele : styles.typeBadgePresencial,
              ]}
            >
              <Text
                style={[
                  styles.typeBadgeText,
                  isTelemedicine ? styles.typeBadgeTextTele : styles.typeBadgeTextPresencial,
                ]}
              >
                {isTelemedicine ? '📹 Videollamada' : '🏥 Presencial'}
              </Text>
            </View>
            <Chip
              style={[
                styles.statusChip,
                { backgroundColor: STATUS_COLORS[appointment.status] },
              ]}
              textStyle={[
                styles.statusChipText,
                { color: STATUS_TEXT_COLORS[appointment.status] },
              ]}
            >
              {STATUS_LABELS[appointment.status]}
            </Chip>
          </View>

          {/* Doctor info */}
          <View style={styles.doctorRow}>
            <View style={styles.doctorAvatar}>
              <Text style={styles.doctorAvatarText}>👨‍⚕️</Text>
            </View>
            <View style={styles.doctorInfo}>
              <Text style={styles.doctorName}>
                Dr. {appointment.doctor?.firstName || '—'}{' '}
                {appointment.doctor?.lastName || ''}
              </Text>
              {appointment.doctor?.specialty && (
                <Text style={styles.specialty}>{appointment.doctor.specialty}</Text>
              )}
            </View>
          </View>

          {/* Date and time */}
          <View style={styles.dateRow}>
            <View style={styles.dateBlock}>
              <Text style={styles.dateIcon}>📅</Text>
              <View>
                <Text style={styles.dateText} numberOfLines={1}>
                  {formattedDate}
                </Text>
                <Text style={styles.dateYear}>{formattedYear}</Text>
              </View>
            </View>
            <View style={styles.timeBlock}>
              <Text style={styles.timeText}>{formattedTime}</Text>
              <Text style={styles.timeLabel}>hrs</Text>
            </View>
          </View>

          {/* Notes */}
          {appointment.notes && (
            <Text style={styles.notes} numberOfLines={2}>
              📝 {appointment.notes}
            </Text>
          )}

          {/* Action row */}
          {!isCancelled && !isCompleted && (
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.detailButton}
                onPress={onPress}
              >
                <Text style={styles.detailButtonText}>Ver detalle →</Text>
              </TouchableOpacity>

              {onCancel && (
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={(e) => {
                    e.stopPropagation();
                    onCancel();
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancelar</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </Card.Content>
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 12,
  },
  card: {
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  cardCancelled: {
    opacity: 0.65,
  },
  content: {
    paddingVertical: 16,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  typeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  typeBadgeTele: {
    backgroundColor: '#EBF5FB',
  },
  typeBadgePresencial: {
    backgroundColor: '#EAFAF1',
  },
  typeBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  typeBadgeTextTele: {
    color: '#4A90D9',
  },
  typeBadgeTextPresencial: {
    color: '#27AE60',
  },
  statusChip: {
    height: 30,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  doctorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  doctorAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F0F3F4',
    justifyContent: 'center',
    alignItems: 'center',
  },
  doctorAvatarText: {
    fontSize: 26,
  },
  doctorInfo: {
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
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  dateBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  dateIcon: {
    fontSize: 20,
  },
  dateText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1A1A2E',
    textTransform: 'capitalize',
  },
  dateYear: {
    fontSize: 13,
    color: '#7F8C8D',
  },
  timeBlock: {
    alignItems: 'flex-end',
  },
  timeText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#4A90D9',
    fontVariant: ['tabular-nums'],
  },
  timeLabel: {
    fontSize: 12,
    color: '#95A5A6',
  },
  notes: {
    fontSize: 14,
    color: '#7F8C8D',
    marginBottom: 10,
    lineHeight: 20,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  detailButton: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  detailButtonText: {
    fontSize: 15,
    color: '#4A90D9',
    fontWeight: '700',
  },
  cancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E74C3C',
  },
  cancelButtonText: {
    fontSize: 14,
    color: '#E74C3C',
    fontWeight: '600',
  },
});
