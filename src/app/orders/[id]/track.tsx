import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Badge, Card } from '@/components/Card';
import { RouteMap } from '@/components/RouteMap';
import { Header, Screen } from '@/components/Screen';
import { Popup } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { deliveryAgent } from '@/data/catalog';
import { timeOf } from '@/lib/dates';
import { handoverCode, liveStatus, statusLabel, statusTone } from '@/lib/orders';
import { useStore } from '@/lib/store';
import { useNow } from '@/lib/useNow';
import { colors, radius } from '@/theme/tokens';

export default function Track() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { orders, backend, upsert } = useStore();
  const now = useNow(2000);
  const order = orders.find((o) => o.id === id);
  const [arrivedPopup, setArrivedPopup] = useState(false);
  const shown = useRef(false);
  const status = order ? liveStatus(order, backend, now) : 'pending';

  useEffect(() => {
    if (status === 'arrived' && !shown.current) {
      shown.current = true;
      setArrivedPopup(true);
    }
  }, [status]);

  if (!order) return null;

  const age = (now - new Date(order.createdAt).getTime()) / 1000;
  const progress =
    status === 'arrived' || status === 'delivered'
      ? 1
      : status === 'in_transit'
        ? backend
          ? 0.6
          : Math.min(0.95, 0.1 + ((age - 40) / 50) * 0.85)
        : 0.02;

  const confirmDelivery = async () => {
    await upsert('orders', { ...order, status: 'delivered', deliveredAt: new Date().toISOString() });
    router.replace({ pathname: '/orders/[id]/summary', params: { id: order.id } });
  };

  return (
    <Screen footer={status === 'arrived' ? <Button title="Confirm Delivery" onPress={confirmDelivery} /> : undefined}>
      <Header title="Track delivery" />
      <RouteMap progress={progress} />

      {status === 'arrived' ? (
        <Card style={{ marginTop: 16, gap: 14 }}>
          <View style={styles.between}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <View style={styles.agent}>
                <Ionicons name="person" size={22} color={colors.primary} />
              </View>
              <View>
                <Text variant="label">{deliveryAgent.name}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Ionicons name="star" size={12} color="#F5B301" />
                  <Text variant="small">{deliveryAgent.rating}</Text>
                </View>
              </View>
            </View>
            <Pressable onPress={() => Linking.openURL(`tel:${deliveryAgent.phone}`)} style={styles.call} accessibilityLabel="Call the rider">
              <Ionicons name="call" size={18} color={colors.white} />
            </Pressable>
          </View>
          <View style={styles.between}>
            <Text variant="small">{deliveryAgent.car}</Text>
            <Text variant="label">{deliveryAgent.plate}</Text>
          </View>
          <View style={styles.codeBox}>
            <Text variant="heading" color={colors.success}>Driver is here!</Text>
            <Text variant="small">Code must correspond</Text>
            <Text style={styles.code}>{handoverCode(order)}</Text>
            <Text variant="small" center>Ask the rider for their code. Only accept the package if it matches.</Text>
          </View>
        </Card>
      ) : (
        <Card style={{ marginTop: 16, gap: 10 }}>
          <View style={styles.between}>
            <Text variant="label">Order · {order.code}</Text>
            <Badge label={statusLabel[status]} tone={statusTone[status]} />
          </View>
          <Text variant="bodyStrong">Expected time of delivery: {timeOf(new Date(order.scheduledFor))}</Text>
          <Text variant="small">Delivery Agent: {deliveryAgent.name} · Contact: {deliveryAgent.phone}</Text>
          <View style={styles.banner}>
            <Ionicons name={status === 'in_transit' ? 'bicycle' : 'time-outline'} size={18} color={colors.primary} />
            <Text variant="label" color={colors.primary} style={{ flex: 1 }}>
              {status === 'in_transit' ? 'Rider is on his way. Stay alert!' : status === 'approved' ? 'Confirmed Request. Your package is being packed.' : 'Waiting for the pharmacy to confirm your request.'}
            </Text>
          </View>
          {!backend && status !== 'in_transit' ? (
            <Text variant="small">This preview moves your order along automatically over the next minute or so.</Text>
          ) : null}
        </Card>
      )}

      <Popup visible={arrivedPopup} onClose={() => setArrivedPopup(false)} title="Driver is here!">
        <Text variant="body" center style={{ marginTop: 8 }}>Check the handover code before you accept the package.</Text>
      </Popup>
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  agent: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  call: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
  codeBox: { backgroundColor: colors.successSoft, borderRadius: radius.lg, padding: 16, alignItems: 'center', gap: 4 },
  code: { fontFamily: 'Inter_700Bold', fontSize: 32, letterSpacing: 8, color: colors.text, marginVertical: 4 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: 12 },
});
