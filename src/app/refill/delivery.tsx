import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { Calendar, TimeField } from '@/components/Pickers';
import { Header, Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { formatTime, mediumDate, slashDate } from '@/lib/dates';
import { nextOrderCode } from '@/lib/orders';
import { uuid } from '@/lib/secure';
import { useStore } from '@/lib/store';
import { colors } from '@/theme/tokens';

export default function DeliveryRequest() {
  const { medId, packs } = useLocalSearchParams<{ medId: string; packs?: string }>();
  const { medications, profile, orders, upsert, updateProfile } = useStore();
  const med = medications.find((m) => m.id === medId);
  const n = Number(packs ?? 2) || 2;
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const [date, setDate] = useState(tomorrow);
  const [time, setTime] = useState('14:00');
  const [address, setAddress] = useState(profile?.address ?? '');
  const [editing, setEditing] = useState(!profile?.address);
  const [error, setError] = useState<string>();
  const [confirm, setConfirm] = useState(false);
  const [track, setTrack] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!med || !profile) return null;

  const who = `${profile.alias} · ${profile.anonymous ? 'Anonymous' : profile.name.split(' ')[0]}`;

  const proceed = () => {
    if (address.trim().length < 6) return setError('Enter the address we should deliver to.');
    setConfirm(true);
  };

  const submit = async () => {
    setBusy(true);
    const [h, m] = time.split(':').map(Number);
    const when = new Date(date);
    when.setHours(h, m, 0, 0);
    const id = uuid();
    await upsert('orders', {
      id,
      code: nextOrderCode(orders),
      medicationId: med.id,
      medicationName: `${med.name} ${med.dose}`,
      packs: n,
      method: 'delivery',
      pharmacyId: 'lekki',
      address: address.trim(),
      scheduledFor: when.toISOString(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    if (!profile.address) await updateProfile({ address: address.trim() });
    setBusy(false);
    setConfirm(false);
    setTrack(id);
  };

  return (
    <Screen footer={<Button title="Proceed" onPress={proceed} />}>
      <Header title="Refill Request" />
      <Card style={{ gap: 4, marginBottom: 20 }}>
        <Text variant="small">Requested medication</Text>
        <Text variant="heading">{med.name} {med.dose} · {n} pack{n > 1 ? 's' : ''}</Text>
      </Card>

      <Card style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text variant="small">Nickname / ID</Text>
          <Text variant="bodyStrong">{who}</Text>
        </View>
      </Card>

      <View style={{ marginTop: 16 }}>
        {editing ? (
          <Field label="Delivery address" placeholder="12 Admiralty Way, Lekki, Lagos" value={address} onChangeText={(t) => { setAddress(t); setError(undefined); }} error={error} multiline />
        ) : (
          <Card style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text variant="small">Delivery address</Text>
              <Text variant="bodyStrong">{address}</Text>
            </View>
            <Pressable onPress={() => setEditing(true)} accessibilityRole="button" hitSlop={8}>
              <Text variant="label" color={colors.accent}>change</Text>
            </Pressable>
          </Card>
        )}
      </View>

      <Text variant="label" style={{ marginTop: 24, marginBottom: 10 }}>Preferred delivery date</Text>
      <Calendar value={date} onChange={setDate} minDate={new Date()} />
      <View style={[styles.row, { marginTop: 16, justifyContent: 'space-between' }]}>
        <View>
          <Text variant="label">Preferred time</Text>
          <Text variant="small">{slashDate(date)} · {formatTime(time)}</Text>
        </View>
        <TimeField value={time} onChange={setTime} label="Preferred delivery time" />
      </View>
      <Text variant="small" style={{ marginTop: 12 }}>
        Packages come in plain, unbranded packaging. Riders only see your ID, never your diagnosis.
      </Text>

      <Sheet visible={confirm} onClose={() => setConfirm(false)}>
        <Text variant="title" style={{ marginBottom: 16 }}>Confirm Delivery Request</Text>
        <View style={{ gap: 12 }}>
          <Summary label="Requested medication" value={`${med.name} ${med.dose} · ${n} pack${n > 1 ? 's' : ''}`} />
          <Summary label="Nickname / ID" value={who} />
          <Summary label="Delivery address" value={address} />
          <Summary label="Preferred delivery" value={`${mediumDate(date)} · ${formatTime(time)}`} />
        </View>
        <View style={{ gap: 12, marginTop: 24 }}>
          <Button title="confirm" onPress={submit} loading={busy} />
          <Button title="change" variant="ghost" onPress={() => setConfirm(false)} />
        </View>
      </Sheet>

      <Sheet visible={!!track} onClose={() => router.replace('/delivery')}>
        <Text variant="title" style={{ marginBottom: 8 }}>Request sent ✅</Text>
        <Text variant="body">Do you want to track your Request?</Text>
        <View style={{ gap: 12, marginTop: 24 }}>
          <Button title="Yes, track it" onPress={() => track && router.replace({ pathname: '/orders/[id]/track', params: { id: track } })} />
          <Button title="Not now" variant="ghost" onPress={() => router.replace('/delivery')} />
        </View>
      </Sheet>
    </Screen>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text variant="small">{label}</Text>
      <Text variant="bodyStrong">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
