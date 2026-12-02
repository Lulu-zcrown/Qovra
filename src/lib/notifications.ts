import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Appointment, Medication } from './types';

const supported = Platform.OS !== 'web';

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function ensurePermission() {
  if (!supported) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Medication reminders',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/**
 * Reminder text is deliberately discreet: no drug names or diagnosis show on
 * the lock screen, because this is sensitive health information.
 */
export async function scheduleMedication(med: Medication) {
  if (!supported) return;
  await cancelMedication(med.id);
  if (!med.active || !(await ensurePermission())) return;
  for (const time of med.times) {
    const [hour, minute] = time.split(':').map(Number);
    const content = {
      title: 'Qovra',
      body: 'It’s time for your reminder. Open Qovra to check in.',
      data: { kind: 'medication', medicationId: med.id, time },
    };
    if (med.monthDay) {
      await Notifications.scheduleNotificationAsync({
        identifier: `med-${med.id}-${time}-m`,
        content,
        trigger: { type: Notifications.SchedulableTriggerInputTypes.MONTHLY, day: med.monthDay, hour, minute, channelId: 'reminders' },
      });
    } else if (med.days.length === 0 || med.days.length === 7) {
      await Notifications.scheduleNotificationAsync({
        identifier: `med-${med.id}-${time}`,
        content,
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: 'reminders' },
      });
    } else {
      for (const day of med.days) {
        await Notifications.scheduleNotificationAsync({
          identifier: `med-${med.id}-${time}-${day}`,
          content,
          // expo weekday is 1 = Sunday … 7 = Saturday
          trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: day + 1, hour, minute, channelId: 'reminders' },
        });
      }
    }
  }
}

export async function cancelMedication(id: string) {
  if (!supported) return;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    all
      .filter((n) => n.identifier.startsWith(`med-${id}-`))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

export async function scheduleAppointment(a: Appointment) {
  if (!supported || !(await ensurePermission())) return;
  const when = new Date(new Date(a.at).getTime() - 60 * 60 * 1000);
  if (when.getTime() <= Date.now()) return;
  await Notifications.scheduleNotificationAsync({
    identifier: `appt-${a.id}`,
    content: { title: 'Qovra', body: 'You have a consultation in one hour.', data: { kind: 'appointment', id: a.id } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: 'reminders' },
  });
}

export async function cancelAppointment(id: string) {
  if (!supported) return;
  await Notifications.cancelScheduledNotificationAsync(`appt-${id}`).catch(() => {});
}

export async function cancelAll() {
  if (!supported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}
