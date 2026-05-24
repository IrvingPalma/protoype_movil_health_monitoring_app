import prisma from '../lib/prisma';

interface FcmMessage {
  message: {
    token: string;
    notification: {
      title: string;
      body: string;
    };
    data?: Record<string, string>;
  };
}

export class NotificationsService {
  private firebaseServerKey: string;

  constructor() {
    this.firebaseServerKey = process.env.FIREBASE_SERVER_KEY ?? '';
  }

  async sendPushNotification(
    deviceToken: string,
    title: string,
    body: string,
    data?: object
  ): Promise<void> {
    if (!this.firebaseServerKey) {
      console.warn('[Notifications] FIREBASE_SERVER_KEY not set. Skipping push notification.');
      return;
    }

    // Convert data values to strings as FCM requires
    const stringData: Record<string, string> = {};
    if (data) {
      for (const [key, value] of Object.entries(data)) {
        stringData[key] = String(value);
      }
    }

    const payload: FcmMessage = {
      message: {
        token: deviceToken,
        notification: { title, body },
        ...(Object.keys(stringData).length > 0 && { data: stringData }),
      },
    };

    // FCM v1 API (HTTP)
    const response = await fetch(
      'https://fcm.googleapis.com/v1/projects/YOUR_PROJECT_ID/messages:send',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.firebaseServerKey}`,
        },
        body: JSON.stringify(payload),
      }
    );

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(
        `[Notifications] Failed to send push notification. Status: ${response.status}. Body: ${errorBody}`
      );
      return;
    }

    console.log(`[Notifications] Push notification sent to device ${deviceToken}`);
  }

  async scheduleReminderCheck(): Promise<void> {
    try {
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      // Get all active medications with reminders matching current HH:mm
      const reminders = await prisma.reminder.findMany({
        where: {
          time: currentTime,
          taken: false,
          medication: {
            active: true,
          },
        },
        include: {
          medication: {
            include: {
              patient: {
                select: {
                  deviceToken: true,
                  firstName: true,
                },
              },
            },
          },
        },
      });

      for (const reminder of reminders) {
        const { medication } = reminder;
        const { patient } = medication;

        if (!patient.deviceToken) continue;

        await this.sendPushNotification(
          patient.deviceToken,
          'Recordatorio de Medicamento',
          `${patient.firstName}, es hora de tomar: ${medication.name} (${medication.dosage})`,
          {
            type: 'MEDICATION_REMINDER',
            reminderId: reminder.id,
            medicationId: medication.id,
          }
        );
      }

      if (reminders.length > 0) {
        console.log(
          `[Notifications] Sent ${reminders.length} medication reminder(s) at ${currentTime}.`
        );
      }
    } catch (error) {
      console.error('[Notifications] Error during reminder check:', error);
    }
  }

  async sendAppointmentReminder(appointment: {
    id: string;
    scheduledAt: Date;
    type: string;
    patient?: {
      deviceToken?: string | null;
      firstName: string;
    };
    doctor?: {
      firstName: string;
      lastName: string;
    };
  }): Promise<void> {
    if (!appointment.patient?.deviceToken) return;

    const scheduledTime = new Date(appointment.scheduledAt).toLocaleString(
      'es-PE',
      {
        dateStyle: 'short',
        timeStyle: 'short',
        timeZone: 'America/Lima',
      }
    );

    const doctorName = appointment.doctor
      ? `Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName}`
      : 'su médico';

    const title = 'Recordatorio de Cita Médica';
    const body = `${appointment.patient.firstName}, tiene una cita con ${doctorName} el ${scheduledTime}.${appointment.type === 'TELEMEDICINE' ? ' Será por videollamada.' : ''}`;

    await this.sendPushNotification(
      appointment.patient.deviceToken,
      title,
      body,
      {
        type: 'APPOINTMENT_REMINDER',
        appointmentId: appointment.id,
      }
    );
  }
}

export const notificationsService = new NotificationsService();
