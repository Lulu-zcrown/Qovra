import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { Button } from '@/components/Button';
import { Badge, Card } from '@/components/Card';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { formatTime, relativeDay } from '@/lib/dates';
import { dosesForDay, needsRefill } from '@/lib/meds';
import { useStore } from '@/lib/store';
import type { Medication } from '@/lib/types';
import { colors, radius } from '@/theme/tokens';

function nextFor(med: Medication) {
  const now = new Date();
  for (let i = 0; i < 8; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const hit = dosesForDay([{ ...med, active: true }], d).find((s) => {
      if (i > 0) return true;
      const [h, m] = s.time.split(':').map(Number);
      return h * 60 + m > now.getHours() * 60 + now.getMinutes();
    });
    if (hit) return `${relativeDay(d)} ${formatTime(hit.time)}`;
  }
  return '—';
}

export default function AddReminder() {
  const { medications, upsert } = useStore();
  const [tab, setTab] = useState<'past' | 'new'>('past');

  return (
    <Screen>
      <Header title="Add reminder" />
      <View style={styles.segment}>
        {(
          [
            ['past', 'From Past Medicines'],
            ['new', 'Add New Medicines'],
          ] as const
        ).map(([k, label]) => (
          <Pressable
            key={k}
            onPress={() => (k === 'new' ? router.push('/medications/add') : setTab(k))}
            style={[styles.segItem, tab === k && styles.segActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === k }}>
            <Text variant="label" color={tab === k ? colors.white : colors.textMuted}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {medications.length === 0 ? (
        <View style={{ alignItems: 'center', gap: 8, marginTop: 60 }}>
          <Ionicons name="alarm-outline" size={40} color={colors.textSubtle} />
          <Text variant="heading">No medicines yet</Text>
          <Text variant="body" center>Add a medicine to set up its reminder.</Text>
          <Button title="Add New Medicines" onPress={() => router.push('/medications/add')} style={{ alignSelf: 'stretch', marginTop: 12 }} />
        </View>
      ) : (
        <View style={{ gap: 12, marginTop: 20 }}>
          {medications.map((m) => (
            <Card key={m.id} style={{ gap: 10 }} onPress={() => router.push({ pathname: '/medications/add', params: { id: m.id } })} accessibilityLabel={`Edit ${m.name} reminder`}>
              <View style={styles.row}>
                <Text variant="label" color={colors.accent}>{m.active ? nextFor(m) : 'Paused'}</Text>
                <Switch
                  value={m.active}
                  onValueChange={(v) => upsert('medications', { ...m, active: v })}
                  trackColor={{ true: colors.accent, false: colors.border }}
                  accessibilityLabel={`${m.name} reminders`}
                />
              </View>
              <Text variant="heading">{m.name} <Text variant="small">{m.dose}</Text></Text>
              <View style={styles.row}>
                <Text variant="small">{m.timing} · {m.quantity} {m.unit}{m.quantity > 1 ? 's' : ''} · {m.times.map(formatTime).join(', ')}</Text>
              </View>
              {needsRefill(m) ? <Badge label="Refill needed soon!" tone="danger" /> : null}
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 4 },
  segItem: { flex: 1, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segActive: { backgroundColor: colors.primary },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
