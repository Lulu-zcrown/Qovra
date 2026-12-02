import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Text } from '@/components/Text';
import { mediumDate } from '@/lib/dates';
import { needsRefill } from '@/lib/meds';
import { liveStatus, statusLabel } from '@/lib/orders';
import { useStore } from '@/lib/store';
import type { Order, OrderStatus } from '@/lib/types';
import { useNow } from '@/lib/useNow';
import { colors, fonts } from '@/theme/tokens';

const ink = '#16363D';
const grey = '#61777D';

// Order groups and dot colours from the "OVERVIEW AND LOGISTICS SCREEN" frame.
const groups: { title: string; statuses: OrderStatus[]; dot: string }[] = [
  { title: 'Pending Delivery', statuses: ['pending', 'approved', 'ready'], dot: '#F59E0B' },
  { title: 'In transit', statuses: ['in_transit', 'arrived'], dot: '#0B6FD6' },
  { title: 'Delivered', statuses: ['delivered', 'picked_up'], dot: '#5FB3C4' },
  { title: 'Cancelled', statuses: ['cancelled'], dot: '#DC2626' },
];

export default function Delivery() {
  const { orders, medications, backend } = useStore();
  const now = useNow();
  const sorted = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const low = medications.find(needsRefill) ?? medications[0];
  const requestRefill = () => (low ? router.push({ pathname: '/refill/[medId]', params: { medId: low.id } }) : router.push('/medications/add'));

  const OrderCard = ({ o, dot }: { o: Order; dot: string }) => {
    const status = liveStatus(o, backend, now);
    return (
      <Pressable
        style={styles.card}
        onPress={() => router.push({ pathname: '/orders/[id]', params: { id: o.id } })}
        accessibilityRole="button"
        accessibilityLabel={`Order ${o.code}, ${statusLabel[status]}`}
      >
        <View style={styles.between}>
          <Text style={styles.code}>Order · {o.code}</Text>
          <View style={[styles.dot, { backgroundColor: dot }]} />
        </View>
        <Text style={styles.name}>
          {o.medicationName} · {o.packs} pack{o.packs > 1 ? 's' : ''}
        </Text>
        <Text style={styles.code}>
          {o.method === 'pickup' ? 'Pick up · ' : ''}Requested · {mediumDate(new Date(o.createdAt))}
        </Text>
        <Text style={styles.view}>View details</Text>
      </Pressable>
    );
  };

  return (
    <Screen bottomInset={TAB_BAR_SPACE}>
      <Pressable onPress={() => router.navigate('/home')} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
        <Ionicons name="chevron-back" size={10} color={colors.primary} />
        <Text style={styles.backText}>Back</Text>
      </Pressable>
      <Text style={styles.title}>Refill requests and Delivery status</Text>

      {orders.length === 0 ? (
        <View style={{ alignItems: 'center', gap: 8, marginTop: 40 }}>
          <MaterialCommunityIcons name="truck-outline" size={44} color={colors.textSubtle} />
          <Text variant="heading">No refill requests yet</Text>
          <Text variant="body" center>
            {medications.length ? 'Request a refill and choose delivery or pick up.' : 'Add your medicines first, then request refills here.'}
          </Text>
        </View>
      ) : null}

      {groups.map((g) => {
        const list = sorted.filter((o) => g.statuses.includes(liveStatus(o, backend, now)));
        if (!list.length) return null;
        return (
          <View key={g.title}>
            <Text style={styles.section}>{g.title}</Text>
            <View style={{ gap: 16 }}>
              {list.map((o) => (
                <OrderCard key={o.id} o={o} dot={g.dot} />
              ))}
            </View>
          </View>
        );
      })}

      <Button title="Request a refill" onPress={requestRefill} style={{ marginTop: 32 }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 8, minHeight: 24, alignSelf: 'flex-start' },
  backText: { fontFamily: fonts.semibold, fontSize: 10, color: colors.primary },
  title: { fontFamily: fonts.semibold, fontSize: 21, lineHeight: 28, color: ink, marginTop: 4 },
  section: { fontFamily: fonts.semibold, fontSize: 13, color: ink, marginTop: 20, marginBottom: 14 },
  card: { backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: '#E3EBEC', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 16 },
  code: { fontFamily: fonts.regular, fontSize: 10, color: grey },
  dot: { width: 8, height: 8, borderRadius: 4 },
  name: { fontFamily: fonts.bold, fontSize: 13, color: ink, marginTop: 6, marginBottom: 6 },
  view: { fontFamily: fonts.semibold, fontSize: 10, color: colors.primary, marginTop: 18 },
});
