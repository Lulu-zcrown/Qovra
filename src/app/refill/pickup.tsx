import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, TextLink } from '@/components/Button';
import { Badge, Card } from '@/components/Card';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { pharmacies } from '@/data/catalog';
import { nextOrderCode } from '@/lib/orders';
import { uuid } from '@/lib/secure';
import { useStore } from '@/lib/store';
import { colors, radius } from '@/theme/tokens';

export default function PickupRequest() {
  const { medId, packs } = useLocalSearchParams<{ medId: string; packs?: string }>();
  const { medications, orders, upsert } = useStore();
  const med = medications.find((m) => m.id === medId);
  const n = Number(packs ?? 2) || 2;
  const [selected, setSelected] = useState<string | null>(null);
  const [step, setStep] = useState<'choose' | 'confirm' | 'done'>('choose');
  const [busy, setBusy] = useState(false);
  if (!med) return null;
  const pharmacy = pharmacies.find((p) => p.id === selected);

  const submit = async () => {
    if (!pharmacy) return;
    setBusy(true);
    const when = new Date();
    when.setDate(when.getDate() + pharmacy.dayOffset);
    const [h, m] = pharmacy.time.split(':').map(Number);
    when.setHours(h, m, 0, 0);
    await upsert('orders', {
      id: uuid(),
      code: nextOrderCode(orders),
      medicationId: med.id,
      medicationName: `${med.name} ${med.dose}`,
      packs: n,
      method: 'pickup',
      pharmacyId: pharmacy.id,
      address: pharmacy.address,
      scheduledFor: when.toISOString(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    setBusy(false);
    setStep('done');
  };

  if (step === 'done') {
    return (
      <Screen scroll={false} contentStyle={{ justifyContent: 'center', alignItems: 'center' }} footer={<Button title="Back to logistics" onPress={() => router.replace('/delivery')} />}>
        <View style={styles.doneIcon}>
          <Ionicons name="checkmark" size={48} color={colors.white} />
        </View>
        <Text variant="title" center style={{ marginTop: 24 }}>WE WILL BE EXPECTING YOU!</Text>
        <Text variant="heading" center color={colors.accent} style={{ marginTop: 8 }}>THANK YOU.</Text>
        <Text variant="body" center style={{ marginTop: 16 }}>
          {pharmacy?.name} · {pharmacy?.slot}. Show your order code at the counter.
        </Text>
      </Screen>
    );
  }

  if (step === 'confirm' && pharmacy) {
    return (
      <Screen footer={<Button title="DONE!" onPress={submit} loading={busy} />}>
        <Header title="CONFIRM PICK UP" onBack={() => setStep('choose')} />
        <Card style={{ gap: 14 }}>
          <Row label="Pharmacy" value={pharmacy.name} />
          <Row label="Medication" value={`${med.name} ${med.dose} · ${n} pack${n > 1 ? 's' : ''}`} />
          <Row label="Location" value={pharmacy.address} />
          <Row label="Pickup" value={pharmacy.slot.replace(',', ' ·')} />
        </Card>
        <Card style={{ marginTop: 16, gap: 12 }}>
          <Text variant="bodyStrong">Would you want to change location of pick up?</Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Button title="YES" variant="outline" compact style={{ flex: 1 }} onPress={() => setStep('choose')} />
            <Button title="NO" compact style={{ flex: 1 }} onPress={submit} />
          </View>
        </Card>
        <View style={{ marginTop: 20 }}>
          <TextLink title="Would you want a Delivery?" onPress={() => router.replace({ pathname: '/refill/delivery', params: { medId: med.id, packs: String(n) } })} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen footer={<Button title="CONFIRM PICK UP REQUEST" disabled={!selected} onPress={() => setStep('confirm')} />}>
      <Header title="Pick Up Request" />
      <Text variant="body" style={{ marginBottom: 16 }}>Choose where to collect {med.name} {med.dose}.</Text>
      <View style={{ gap: 12 }}>
        {pharmacies.map((p) => {
          const on = selected === p.id;
          return (
            <Pressable key={p.id} onPress={() => setSelected(p.id)} style={[styles.pharmacy, on && styles.on]} accessibilityRole="radio" accessibilityState={{ selected: on }}>
              <View style={styles.storeIcon}>
                <Ionicons name="storefront-outline" size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text variant="label">{p.name}</Text>
                <Text variant="small">{p.address}</Text>
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <Badge label="Available" tone="success" />
                  <Text variant="small" color={colors.text}>{p.slot}</Text>
                </View>
              </View>
              <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? colors.primary : colors.textSubtle} />
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text variant="small">{label}</Text>
      <Text variant="bodyStrong">{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pharmacy: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  on: { borderColor: colors.accent, backgroundColor: colors.primaryTint },
  storeIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  doneIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
});
