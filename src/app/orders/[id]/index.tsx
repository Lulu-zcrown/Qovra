import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Badge, Card } from '@/components/Card';
import { Header, Screen } from '@/components/Screen';
import { InfoSheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { pharmacies, pharmacyContact } from '@/data/catalog';
import { longDate, timeOf } from '@/lib/dates';
import { liveStatus, statusLabel, statusTone } from '@/lib/orders';
import { useStore } from '@/lib/store';
import type { OrderStatus } from '@/lib/types';
import { useNow } from '@/lib/useNow';
import { colors } from '@/theme/tokens';

const steps: { key: OrderStatus[]; label: string }[] = [
  { key: ['pending'], label: 'Requested' },
  { key: ['approved'], label: 'Approved' },
  { key: ['in_transit', 'ready'], label: 'On the way' },
  { key: ['arrived', 'delivered', 'picked_up'], label: 'Delivered' },
];

export default function OrderDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { orders, backend, upsert } = useStore();
  const now = useNow();
  const [cancel, setCancel] = useState(false);
  const order = orders.find((o) => o.id === id);
  if (!order) return null;
  const status = liveStatus(order, backend, now);
  const pharmacy = pharmacies.find((p) => p.id === order.pharmacyId) ?? pharmacies[0];
  const stepIndex = steps.findIndex((s) => s.key.includes(status));
  const scheduled = new Date(order.scheduledFor);

  const location: Record<OrderStatus, string> = {
    pending: 'Preparing at pharmacy',
    approved: 'Packed at pharmacy',
    in_transit: `${pharmacy.name.split('· ')[1]} hub (live)`,
    arrived: 'At your location',
    delivered: 'Delivery complete',
    ready: `Ready at ${pharmacy.name}`,
    picked_up: 'Collected',
    cancelled: 'Cancelled',
  };

  return (
    <Screen
      footer={
        status === 'in_transit' || status === 'arrived' ? (
          <Button title="Track delivery" onPress={() => router.push({ pathname: '/orders/[id]/track', params: { id: order.id } })} />
        ) : status === 'delivered' || status === 'picked_up' ? (
          <Button title="View delivery summary" onPress={() => router.push({ pathname: '/orders/[id]/summary', params: { id: order.id } })} />
        ) : status === 'ready' ? (
          <Button title="I’ve picked it up" onPress={() => upsert('orders', { ...order, status: 'picked_up', deliveredAt: new Date().toISOString() })} />
        ) : (
          <Button title="Back to logistics" variant="outline" onPress={() => router.replace('/delivery')} />
        )
      }>
      <Header title="Order Details" />
      <Card style={{ gap: 16 }}>
        <View style={styles.between}>
          <Text variant="heading">Order ID · {order.code}</Text>
          <Badge label={statusLabel[status]} tone={statusTone[status]} />
        </View>

        {status !== 'cancelled' ? (
          <View style={styles.progress}>
            {steps.map((s, i) => (
              <View key={s.label} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <View style={[styles.stepDot, i <= stepIndex && styles.stepOn]}>
                  {i <= stepIndex ? <Ionicons name="checkmark" size={12} color={colors.white} /> : null}
                </View>
                <Text style={{ fontSize: 10 }} color={i <= stepIndex ? colors.text : colors.textSubtle} center>{s.label}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <Section title="MEDICATION(S)">
          <Text variant="bodyStrong">{order.medicationName} ({order.packs} PACK{order.packs > 1 ? 'S' : ''})</Text>
          <Text variant="small">Requested · {longDate(new Date(order.createdAt))}</Text>
          {order.approvedAt || stepIndex >= 1 ? (
            <Text variant="small">Approved · {longDate(new Date(order.approvedAt ?? order.createdAt))}</Text>
          ) : null}
        </Section>
        <Section title="PHARMACY">
          <Text variant="bodyStrong">{pharmacy.name}</Text>
          <Text variant="small">Contact: {pharmacyContact}</Text>
          <Text variant="small">
            {order.method === 'delivery' ? 'Delivery' : 'Pick up'} date: {longDate(scheduled)}.
          </Text>
        </Section>
        <Section title="STATUS">
          <Text variant="bodyStrong">{statusLabel[status]}</Text>
          <Text variant="small">LOCATION: {location[status]}</Text>
          <Text variant="small">
            {status === 'delivered' || status === 'picked_up'
              ? `DELIVERED: ${longDate(new Date(order.deliveredAt ?? order.scheduledFor))}`
              : status === 'pending'
                ? 'DELIVERY TIME: Awaiting confirmation'
                : `${order.method === 'delivery' ? 'DELIVERY' : 'PICK UP'} TIME: ${timeOf(scheduled)}`}
          </Text>
        </Section>
      </Card>
      {status === 'pending' ? (
        <Button title="Cancel request" variant="danger" style={{ marginTop: 16 }} onPress={() => setCancel(true)} />
      ) : null}
      <InfoSheet
        visible={cancel}
        onClose={() => setCancel(false)}
        title="Cancel this request?"
        body="You can request another refill whenever you’re ready."
        actionLabel="Cancel request"
        destructive
        onAction={async () => {
          await upsert('orders', { ...order, status: 'cancelled' });
          setCancel(false);
        }}
        secondaryLabel="Keep request"
      />
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 4, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 14 }}>
      <Text variant="smallStrong" color={colors.textMuted}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progress: { flexDirection: 'row' },
  stepDot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  stepOn: { backgroundColor: colors.accent, borderColor: colors.accent },
});
