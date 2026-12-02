import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { Badge, Card } from '@/components/Card';
import { Header, Screen } from '@/components/Screen';
import { InfoSheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { longDate, timeOf } from '@/lib/dates';
import { useStore } from '@/lib/store';
import type { Appointment } from '@/lib/types';
import { colors } from '@/theme/tokens';

export default function Appointments() {
  const { appointments, upsert } = useStore();
  const [cancel, setCancel] = useState<Appointment | null>(null);
  const now = Date.now();
  const upcoming = appointments.filter((a) => a.status === 'booked' && new Date(a.at).getTime() > now - 60 * 60_000).sort((a, b) => a.at.localeCompare(b.at));
  const past = appointments.filter((a) => !upcoming.includes(a)).sort((a, b) => b.at.localeCompare(a.at));

  return (
    <Screen footer={<Button title="Book an appointment" onPress={() => router.push('/telehealth/book')} />}>
      <Header title="Appointments" />
      {upcoming.length === 0 ? (
        <View style={{ alignItems: 'center', gap: 8, marginVertical: 40 }}>
          <Ionicons name="calendar-outline" size={40} color={colors.textSubtle} />
          <Text variant="heading">No upcoming appointments</Text>
          <Text variant="body" center>Book a private video consultation with a provider.</Text>
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {upcoming.map((a) => {
            const startsIn = new Date(a.at).getTime() - now;
            const joinable = startsIn < 15 * 60_000;
            return (
              <Card key={a.id} style={{ gap: 10 }}>
                <Text variant="heading">{a.doctorName}</Text>
                <Text variant="small">{a.specialty}</Text>
                <Text variant="bodyStrong">{longDate(new Date(a.at))} · {timeOf(new Date(a.at))}</Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  {joinable ? (
                    <Button title="Join video call" compact style={{ flex: 1 }} onPress={() => router.push({ pathname: '/telehealth/call', params: { doctor: a.doctorId } })} />
                  ) : (
                    <Button title="Reschedule" variant="outline" compact style={{ flex: 1 }} onPress={() => router.push({ pathname: '/telehealth/book', params: { reschedule: a.id } })} />
                  )}
                  <Button title="Cancel" variant="danger" compact style={{ flex: 1 }} onPress={() => setCancel(a)} />
                </View>
              </Card>
            );
          })}
        </View>
      )}
      {past.length ? (
        <View style={{ gap: 12, marginTop: 24 }}>
          <Text variant="heading" style={{ fontSize: 16 }}>Past and cancelled</Text>
          {past.map((a) => (
            <Card key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text variant="label">{a.doctorName}</Text>
                <Text variant="small">{longDate(new Date(a.at))} · {timeOf(new Date(a.at))}</Text>
              </View>
              <Badge label={a.status === 'cancelled' ? 'Cancelled' : 'Completed'} tone={a.status === 'cancelled' ? 'danger' : 'neutral'} />
            </Card>
          ))}
        </View>
      ) : null}
      <InfoSheet
        visible={!!cancel}
        onClose={() => setCancel(null)}
        title="Cancel this appointment?"
        body="You can book another date whenever you are ready."
        actionLabel="Cancel appointment"
        destructive
        onAction={async () => {
          if (cancel) await upsert('appointments', { ...cancel, status: 'cancelled' });
          setCancel(null);
        }}
        secondaryLabel="Keep appointment"
      />
    </Screen>
  );
}
