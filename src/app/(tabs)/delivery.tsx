import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { Badge, Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Text } from '@/components/Text';
import { mediumDate } from '@/lib/dates';
import { needsRefill } from '@/lib/meds';
import { isOpen, liveStatus, statusLabel, statusTone } from '@/lib/orders';
import { useStore } from '@/lib/store';
import type { Order } from '@/lib/types';
import { useNow } from '@/lib/useNow';
import { colors } from '@/theme/tokens';

export default function Delivery() {
  const { orders, medications, backend } = useStore();
  const now = useNow();
  const sorted = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const open = sorted.filter((o) => isOpen(liveStatus(o, backend, now)));
  const past = sorted.filter((o) => !isOpen(liveStatus(o, backend, now)));
  const low = medications.find(needsRefill) ?? medications[0];

  const OrderCard = ({ o, highlight }: { o: Order; highlight?: boolean }) => {
    const status = liveStatus(o, backend, now);
    return (
      <Card
        style={[{ gap: 8 }, highlight && { borderColor: colors.accent }]}
        onPress={() => router.push({ pathname: '/orders/[id]', params: { id: o.id } })}
        accessibilityLabel={`Order ${o.code}, ${statusLabel[status]}`}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="label">Order · {o.code}</Text>
          <Badge label={statusLabel[status]} tone={statusTone[status]} />
        </View>
        <Text variant="bodyStrong">{o.medicationName} · {o.packs} pack{o.packs > 1 ? 's' : ''}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text variant="small">{o.method === 'delivery' ? 'Delivery' : 'Pick up'} · Requested {mediumDate(new Date(o.createdAt))}</Text>
          <Text variant="smallStrong" color={colors.accent}>View details</Text>
        </View>
      </Card>
    );
  };

  return (
    <Screen bottomInset={TAB_BAR_SPACE}>
      <Text variant="title" style={{ marginBottom: 4 }}>Refill requests and Delivery status</Text>
      <Text variant="body" style={{ marginBottom: 20 }}>Track your refills from request to your door.</Text>

      {low ? (
        <Button title="Request a refill" onPress={() => router.push({ pathname: '/refill/[medId]', params: { medId: low.id } })} style={{ marginBottom: 24 }} />
      ) : null}

      {orders.length === 0 ? (
        <View style={{ alignItems: 'center', gap: 8, marginTop: 40 }}>
          <MaterialCommunityIcons name="truck-outline" size={44} color={colors.textSubtle} />
          <Text variant="heading">No refill requests yet</Text>
          <Text variant="body" center>
            {medications.length ? 'Request a refill and choose delivery or pick up.' : 'Add your medicines first, then request refills here.'}
          </Text>
          {!medications.length ? <Button title="Add a medicine" onPress={() => router.push('/medications/add')} style={{ alignSelf: 'stretch', marginTop: 12 }} /> : null}
        </View>
      ) : null}

      {open.length ? (
        <View style={{ gap: 12, marginBottom: 24 }}>
          <Text variant="heading" style={{ fontSize: 16 }}>Pending Delivery</Text>
          {open.map((o, i) => <OrderCard key={o.id} o={o} highlight={i === 0} />)}
        </View>
      ) : null}
      {past.length ? (
        <View style={{ gap: 12 }}>
          <Text variant="heading" style={{ fontSize: 16 }}>Past orders</Text>
          {past.map((o) => <OrderCard key={o.id} o={o} />)}
        </View>
      ) : null}
    </Screen>
  );
}
