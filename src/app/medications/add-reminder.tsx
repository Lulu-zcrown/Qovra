import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { formatTime, relativeDay } from '@/lib/dates';
import { dosesForDay, needsRefill } from '@/lib/meds';
import { useStore } from '@/lib/store';
import type { Medication } from '@/lib/types';
import { colors, fonts } from '@/theme/tokens';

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

/** The large rounded switch from the design. */
function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      hitSlop={6}
      style={[styles.track, { backgroundColor: value ? colors.accent : '#C9D7D9', alignItems: value ? 'flex-end' : 'flex-start' }]}
    >
      <View style={styles.knob} />
    </Pressable>
  );
}

const PillIcon = () => (
  <View style={styles.pill}>
    <MaterialCommunityIcons name="pill" size={22} color="#475569" />
  </View>
);

// Matches the "ADD REMINDER" frame.
export default function AddReminder() {
  const { medications, upsert } = useStore();
  const [showPast, setShowPast] = useState(true);

  return (
    <Screen>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/medications'))}
        accessibilityRole="button"
        style={{ alignSelf: 'flex-start', marginTop: 8 }}
      >
        <Text style={styles.back}>‹ Back</Text>
      </Pressable>
      <Text style={styles.title}>Add reminder</Text>

      <View style={styles.option}>
        <Text style={styles.optionText}>From Past Medicines</Text>
        <Toggle value={showPast} onChange={setShowPast} label="From Past Medicines" />
      </View>
      <View style={[styles.option, { marginTop: 12 }]}>
        <Text style={styles.optionText}>Add New Medicines</Text>
        <Toggle value={false} onChange={() => router.push('/medications/add')} label="Add New Medicines" />
      </View>

      {medications.length === 0 ? (
        <View style={{ alignItems: 'center', gap: 8, marginTop: 50 }}>
          <Ionicons name="alarm-outline" size={40} color={colors.textSubtle} />
          <Text variant="heading">No medicines yet</Text>
          <Text variant="body" center>
            Add a medicine to set up its reminder.
          </Text>
          <Button title="Add New Medicines" onPress={() => router.push('/medications/add')} style={{ alignSelf: 'stretch', marginTop: 12 }} />
        </View>
      ) : showPast ? (
        <View style={{ marginTop: 14 }}>
          {medications.map((m) => (
            <View key={m.id}>
              <View style={styles.when}>
                <Text style={{ fontSize: 20 }}>⏰</Text>
                <Text style={styles.whenText}>{m.active ? nextFor(m) : 'Paused'}</Text>
              </View>
              <View style={styles.card}>
                <Pressable
                  style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
                  onPress={() => router.push({ pathname: '/medications/add', params: { id: m.id } })}
                  accessibilityRole="button"
                  accessibilityLabel={`Edit ${m.name} reminder`}
                >
                  <PillIcon />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.name}>{m.name}</Text>
                    <Text style={styles.meta}>{m.dose}</Text>
                    {m.timing ? <Text style={styles.meta}>{m.timing}</Text> : null}
                  </View>
                </Pressable>
                <View style={{ alignItems: 'flex-end', gap: 8 }}>
                  <View style={styles.chip}>
                    <Text style={styles.chipText}>
                      {m.quantity} {cap(m.unit)}
                      {m.quantity > 1 ? 's' : ''}
                    </Text>
                  </View>
                  {needsRefill(m) ? <Text style={styles.refill}>Refill needed soon!!!</Text> : null}
                  <Toggle value={m.active} onChange={(v) => upsert('medications', { ...m, active: v })} label={`${m.name} reminders`} />
                </View>
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const styles = StyleSheet.create({
  back: { fontFamily: fonts.medium, fontSize: 12, color: colors.primary },
  title: { fontFamily: fonts.semibold, fontSize: 24, color: '#16363D', marginTop: 6, marginBottom: 28 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DDE7E8',
    height: 56,
    paddingLeft: 16,
    paddingRight: 15,
  },
  optionText: { fontFamily: fonts.medium, fontSize: 13.5, color: '#16363D' },
  track: { width: 61, height: 30, borderRadius: 15, padding: 3, justifyContent: 'center' },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.white },
  when: { flexDirection: 'row', alignItems: 'center', gap: 20, paddingLeft: 20, height: 52, marginTop: 4 },
  whenText: { fontFamily: fonts.regular, fontSize: 12, color: '#61777D' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#DDE7E8',
    paddingHorizontal: 15,
    paddingVertical: 24,
  },
  pill: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#DDE7E8',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontFamily: fonts.medium, fontSize: 14, color: '#16363D' },
  meta: { fontFamily: fonts.regular, fontSize: 11.5, color: '#61777D', marginTop: 4 },
  chip: { width: 128, height: 26, borderRadius: 8, backgroundColor: '#E8F4F5', alignItems: 'center', justifyContent: 'center' },
  chipText: { fontFamily: fonts.regular, fontSize: 11.5, color: colors.primary },
  refill: { fontFamily: fonts.regular, fontSize: 11, color: '#61777D', marginTop: -2 },
});
