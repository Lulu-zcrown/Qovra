import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BigButton, Box } from '@/components/Flow';
import { Screen } from '@/components/Screen';
import { InfoSheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { pharmacies, pharmacyContact } from '@/data/catalog';
import { longDate, timeOf } from '@/lib/dates';
import { liveStatus, statusLabel } from '@/lib/orders';
import { useStore } from '@/lib/store';
import type { OrderStatus } from '@/lib/types';
import { useNow } from '@/lib/useNow';
import { colors, fonts } from '@/theme/tokens';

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
    in_transit: `${pharmacy.name.split('· ')[1].toLowerCase()} hub (real-time)`,
    arrived: 'At your location',
    delivered: 'Delivery complete',
    ready: `Ready at ${pharmacy.name}`,
    picked_up: 'Collected',
    cancelled: 'Cancelled',
  };

  const dot = ['in_transit', 'arrived'].includes(status)
    ? '#0B6FD6'
    : ['delivered', 'picked_up', 'ready'].includes(status)
      ? '#5FB3C4'
      : status === 'cancelled'
        ? '#DC2626'
        : '#F59E0B';
  const footer =
    status === 'in_transit' || status === 'arrived' ? (
      <BigButton title="Track delivery" onPress={() => router.push({ pathname: '/orders/[id]/track', params: { id: order.id } })} />
    ) : status === 'delivered' || status === 'picked_up' ? (
      <BigButton title="View delivery summary" onPress={() => router.push({ pathname: '/orders/[id]/summary', params: { id: order.id } })} />
    ) : status === 'ready' ? (
      <BigButton title="I’ve picked it up" onPress={() => upsert('orders', { ...order, status: 'picked_up', deliveredAt: new Date().toISOString() })} />
    ) : order.method === 'delivery' && status !== 'cancelled' ? (
      <BigButton title="Track delivery" onPress={() => router.push({ pathname: '/orders/[id]/track', params: { id: order.id } })} />
    ) : (
      <BigButton title="Back to logistics" onPress={() => router.replace('/delivery')} />
    );

  return (
    <Screen footer={footer}>
      <View style={styles.head}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/delivery'))}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={10}
          style={styles.backBtn}
        >
          <Ionicons name="chevron-back" size={22} color={ink} />
        </Pressable>
        <Text style={styles.title}>Order Details</Text>
      </View>
      <Box style={styles.card}>
        <Text style={styles.strong}>Order ID · {order.code}</Text>
        <Text style={styles.label}>MEDICATION(S)</Text>
        <Text style={styles.strong}>
          {order.medicationName} ({order.packs} PACK{order.packs > 1 ? 'S' : ''})
        </Text>
        <Text style={styles.line}>Requested · {longDate(new Date(order.createdAt))}</Text>
        {order.approvedAt || stepIndex >= 1 ? <Text style={styles.line}>Approved · {longDate(new Date(order.approvedAt ?? order.createdAt))}</Text> : null}
        <Text style={styles.label}>PHARMACY</Text>
        <Text style={styles.strong}>{pharmacy.name}</Text>
        <Text style={styles.line}>Contact: {pharmacyContact}</Text>
        <Text style={styles.line}>
          {order.method === 'delivery' ? 'Delivery' : 'Pick up'} Date: {longDate(scheduled)}.
        </Text>
      </Box>
      <Box style={styles.status}>
        <View style={styles.between}>
          <Text style={styles.statusLabel}>STATUS</Text>
          <View style={[styles.dot, { backgroundColor: dot }]} />
        </View>
        <Text style={styles.statusValue}>{statusLabel[status]}</Text>
        <Text style={styles.small}>LOCATION: {location[status]}</Text>
        <Text style={styles.small}>
          {status === 'delivered' || status === 'picked_up'
            ? `DELIVERED: ${longDate(new Date(order.deliveredAt ?? order.scheduledFor))}`
            : status === 'pending'
              ? 'DELIVERY TIME: Awaiting confirmation'
              : `${order.method === 'delivery' ? 'DELIVERY' : 'PICK UP'} TIME: ${timeOf(scheduled).replace(' ', '')} (real-time)`}
        </Text>
      </Box>
      {status === 'pending' ? (
        <Pressable onPress={() => setCancel(true)} accessibilityRole="button" style={{ alignSelf: 'center', marginTop: 20 }} hitSlop={8}>
          <Text style={styles.cancel}>Cancel request</Text>
        </Pressable>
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

const ink = '#16363D';

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', marginTop: 34, marginBottom: 24 },
  backBtn: { width: 52, height: 44, justifyContent: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 24, color: ink },
  card: { paddingHorizontal: 21, paddingTop: 20, paddingBottom: 20, gap: 14 },
  strong: { fontFamily: fonts.semibold, fontSize: 14, color: ink },
  label: { fontFamily: fonts.medium, fontSize: 11, letterSpacing: 0.4, color: '#61777D' },
  line: { fontFamily: fonts.regular, fontSize: 14, color: ink },
  status: { marginTop: 21, paddingHorizontal: 21, paddingTop: 20, paddingBottom: 22, gap: 12 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  statusLabel: { fontFamily: fonts.regular, fontSize: 12, letterSpacing: 0.3, color: ink },
  statusValue: { fontFamily: fonts.semibold, fontSize: 18, color: colors.primary },
  small: { fontFamily: fonts.regular, fontSize: 11, color: ink },
  cancel: { fontFamily: fonts.medium, fontSize: 13, color: colors.danger },
});
