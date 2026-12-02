import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, TextLink } from '@/components/Button';
import { Card } from '@/components/Card';
import { SoftButton } from '@/components/Flow';
import { Calendar, TimeField } from '@/components/Pickers';
import { Header, Screen } from '@/components/Screen';
import { InfoSheet, Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { doctors } from '@/data/catalog';
import { longDate, timeOf } from '@/lib/dates';
import { uuid } from '@/lib/secure';
import { useStore } from '@/lib/store';
import type { Appointment } from '@/lib/types';
import { colors, fonts, radius } from '@/theme/tokens';

export default function BookAppointment() {
  const params = useLocalSearchParams<{ doctor?: string; reschedule?: string }>();
  const { profile, appointments, upsert } = useStore();
  const rescheduling = appointments.find((a) => a.id === params.reschedule);
  const doctor = doctors.find((d) => d.id === (params.doctor ?? rescheduling?.doctorId ?? profile?.provider?.doctorId)) ?? null;
  const doctorName = doctor?.name ?? profile?.provider?.name ?? 'Dr Tyrone';
  const specialty = doctor?.specialty ?? profile?.provider?.specialty ?? 'General Practitioner';

  const initial = rescheduling
    ? new Date(rescheduling.at)
    : (() => {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        return d;
      })();
  const [date, setDate] = useState(initial);
  const [time, setTime] = useState(rescheduling ? `${String(initial.getHours()).padStart(2, '0')}:${String(initial.getMinutes()).padStart(2, '0')}` : '11:30');
  const [booked, setBooked] = useState<Appointment | null>(null);
  const [cancel, setCancel] = useState(false);
  const [error, setError] = useState<string>();

  const at = () => {
    const [h, m] = time.split(':').map(Number);
    const d = new Date(date);
    d.setHours(h, m, 0, 0);
    return d;
  };

  const book = async () => {
    const when = at();
    if (when.getTime() < Date.now() + 15 * 60_000) return setError('Pick a time at least 15 minutes from now.');
    const appt: Appointment = {
      id: rescheduling?.id ?? uuid(),
      doctorId: doctor?.id ?? 'own-provider',
      doctorName,
      specialty,
      at: when.toISOString(),
      status: 'booked',
      createdAt: rescheduling?.createdAt ?? new Date().toISOString(),
    };
    await upsert('appointments', appt);
    setBooked(appt);
  };

  return (
    <Screen footer={<Button title="Next" onPress={book} />}>
      <Header title="Pick a date and time" />
      <Card style={[styles.row, { marginBottom: 16 }]}>
        <View style={{ flex: 1 }}>
          <Text variant="small">Consultation with</Text>
          <Text variant="label">
            {doctorName} · {specialty}
          </Text>
        </View>
        <Text variant="label" color={colors.accent} onPress={() => router.push('/telehealth/providers')}>
          Change
        </Text>
      </Card>
      <Calendar
        value={date}
        onChange={(d) => {
          setDate(d);
          setError(undefined);
        }}
        minDate={new Date()}
      />
      <Text variant="label" style={{ marginTop: 20, marginBottom: 10 }}>
        Adjust Time/Zone
      </Text>
      <View style={styles.timeCard}>
        <Text variant="small" color={colors.textMuted}>
          (UTC+1) Lagos
        </Text>
        <TimeField
          value={time}
          onChange={(v) => {
            setTime(v);
            setError(undefined);
          }}
          label="Appointment time"
        />
      </View>
      {error ? (
        <Text variant="small" color={colors.danger} style={{ marginTop: 10 }}>
          {error}
        </Text>
      ) : null}
      <Text variant="small" style={{ marginTop: 12 }}>
        Consultations are private video calls. You’ll get a reminder an hour before.
      </Text>

      <Sheet visible={!!booked} onClose={() => router.replace('/telehealth')}>
        <Text variant="title" style={{ marginBottom: 20 }}>
          Your Appointment is Booked!
        </Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1, gap: 8 }}>
            <Text variant="label">Date</Text>
            <View style={styles.tintBox}>
              <Text style={styles.tintText}>{booked ? longDate(new Date(booked.at)) : ''}</Text>
            </View>
          </View>
          <View style={{ flex: 1, gap: 8 }}>
            <Text variant="label">Time</Text>
            <View style={styles.tintBox}>
              <Text style={styles.tintText}>{booked ? timeOf(new Date(booked.at)) : ''}</Text>
            </View>
          </View>
        </View>
        <Text variant="label" style={{ marginTop: 20, marginBottom: 8 }}>
          Doctor
        </Text>
        <View style={styles.docBox}>
          <Text variant="body" color={colors.text}>
            {doctorName} · {specialty}
          </Text>
        </View>
        <View style={{ gap: 12, marginTop: 60 }}>
          <Button title="Reschedule" onPress={() => setBooked(null)} />
          <SoftButton
            title="Cancel Appointment"
            onPress={() => setCancel(true)}
            style={{ height: 56, borderRadius: 16 }}
            textStyle={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.textMuted }}
          />
          <TextLink title="Back to Telehealth" color={colors.primary} onPress={() => router.replace('/telehealth')} />
        </View>
      </Sheet>
      <InfoSheet
        visible={cancel}
        onClose={() => setCancel(false)}
        title="Cancel this appointment?"
        body="You can book another date whenever you are ready."
        actionLabel="Cancel appointment"
        destructive
        onAction={async () => {
          if (booked) await upsert('appointments', { ...booked, status: 'cancelled' });
          setCancel(false);
          setBooked(null);
          router.replace('/telehealth');
        }}
        secondaryLabel="Keep appointment"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  tintBox: { height: 52, borderRadius: 14, backgroundColor: '#E7F2F3', alignItems: 'center', justifyContent: 'center' },
  tintText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  docBox: {
    height: 56,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#F5F8F8',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  timeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  valueBox: { minHeight: 52, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', paddingHorizontal: 16 },
});
