import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Card } from '@/components/Card';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { formatTime, longDate, relativeDay, timeOf } from '@/lib/dates';
import { needsRefill, nextDose } from '@/lib/meds';
import { useStore } from '@/lib/store';
import { colors } from '@/theme/tokens';

export default function Notifications() {
  const { medications, doses, appointments, orders } = useStore();
  const next = nextDose(medications, doses);
  const refills = medications.filter(needsRefill);
  const upcoming = appointments
    .filter((a) => a.status === 'booked' && new Date(a.at) > new Date())
    .sort((a, b) => a.at.localeCompare(b.at));
  const active = orders.filter((o) => ['pending', 'approved', 'in_transit', 'arrived', 'ready'].includes(o.status));

  const items: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string; onPress: () => void }[] = [];
  if (next)
    items.push({
      icon: 'alarm-outline',
      title: `Next dose · ${relativeDay(next.at)} ${formatTime(next.time)}`,
      text: `${next.med.name} ${next.med.dose} · ${next.med.quantity} ${next.med.unit}${next.med.quantity > 1 ? 's' : ''}`,
      onPress: () => router.push('/medications'),
    });
  refills.forEach((m) =>
    items.push({
      icon: 'refresh-outline',
      title: `Refill needed soon`,
      text: `${m.name} ${m.dose} · ${m.remaining} left`,
      onPress: () => router.push({ pathname: '/refill/[medId]', params: { medId: m.id } }),
    }),
  );
  upcoming.forEach((a) =>
    items.push({
      icon: 'calendar-outline',
      title: `Consultation with ${a.doctorName}`,
      text: `${longDate(new Date(a.at))} · ${timeOf(new Date(a.at))}`,
      onPress: () => router.push('/telehealth/appointments'),
    }),
  );
  active.forEach((o) =>
    items.push({
      icon: 'cube-outline',
      title: `Order ${o.code}`,
      text: `${o.medicationName} · ${o.status.replace('_', ' ')}`,
      onPress: () => router.push({ pathname: '/orders/[id]', params: { id: o.id } }),
    }),
  );

  return (
    <Screen>
      <Header title="Notifications" />
      {items.length === 0 ? (
        <View style={{ alignItems: 'center', gap: 8, marginTop: 80 }}>
          <Ionicons name="notifications-off-outline" size={40} color={colors.textSubtle} />
          <Text variant="heading">You’re all caught up</Text>
          <Text variant="body" center>Reminders, refills and appointments will show up here.</Text>
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {items.map((it, i) => (
            <Card key={i} onPress={it.onPress} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={it.icon} size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="label">{it.title}</Text>
                <Text variant="small">{it.text}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}
