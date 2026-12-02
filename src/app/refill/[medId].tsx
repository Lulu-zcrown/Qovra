import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { daysLeft } from '@/lib/meds';
import { useStore } from '@/lib/store';
import { colors, radius } from '@/theme/tokens';

export default function RefillRequest() {
  const { medId } = useLocalSearchParams<{ medId: string }>();
  const { medications, profile } = useStore();
  const med = medications.find((m) => m.id === medId) ?? medications[0];
  const pref = profile?.answers.deliveryPreference;
  const [method, setMethod] = useState<'delivery' | 'pickup'>(pref === 'Pick-up' ? 'pickup' : 'delivery');
  const [packs, setPacks] = useState(2);

  if (!med) {
    return (
      <Screen>
        <Header title="Refill Request" backLabel="Back" />
        <Text variant="body" center style={{ marginTop: 40 }}>Add a medicine first, then you can request refills.</Text>
        <Button title="Add a medicine" onPress={() => router.replace('/medications/add')} style={{ marginTop: 20 }} />
      </Screen>
    );
  }

  const left = daysLeft(med);

  return (
    <Screen
      footer={
        <Button
          title="Refill"
          onPress={() =>
            router.push({
              pathname: method === 'delivery' ? '/refill/delivery' : '/refill/pickup',
              params: { medId: med.id, packs: String(packs) },
            })
          }
        />
      }>
      <Header title="Refill Request" />
      {medications.length > 1 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          {medications.map((m) => (
            <Pressable key={m.id} onPress={() => router.setParams({ medId: m.id })} style={[styles.medChip, m.id === med.id && styles.medChipOn]} accessibilityRole="radio" accessibilityState={{ selected: m.id === med.id }}>
              <Text variant="label" color={m.id === med.id ? colors.white : colors.text}>{m.name}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={styles.icon}>
          <Ionicons name="medical" size={24} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="heading">{med.name}</Text>
          <Text variant="small">{med.dose} · {med.remaining} left{Number.isFinite(left) ? ` · about ${left} day${left === 1 ? '' : 's'}` : ''}</Text>
        </View>
      </Card>

      <Text variant="label" style={{ marginTop: 24, marginBottom: 10 }}>How many packs?</Text>
      <View style={styles.stepper}>
        <Pressable onPress={() => setPacks(Math.max(1, packs - 1))} style={styles.stepBtn} accessibilityLabel="Fewer packs">
          <Ionicons name="remove" size={20} color={colors.primary} />
        </Pressable>
        <Text variant="heading">{packs} pack{packs > 1 ? 's' : ''}</Text>
        <Pressable onPress={() => setPacks(Math.min(6, packs + 1))} style={styles.stepBtn} accessibilityLabel="More packs">
          <Ionicons name="add" size={20} color={colors.primary} />
        </Pressable>
      </View>

      <Text variant="label" style={{ marginTop: 24, marginBottom: 10 }}>How would you like to get it?</Text>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {(
          [
            ['delivery', 'Delivery', 'Discreet delivery to your door'],
            ['pickup', 'Pick Up', 'Collect from a Qovra pharmacy'],
          ] as const
        ).map(([key, label, text]) => {
          const on = method === key;
          return (
            <Pressable key={key} onPress={() => setMethod(key)} style={[styles.option, on && styles.optionOn]} accessibilityRole="radio" accessibilityState={{ selected: on }}>
              {key === 'delivery' ? (
                <MaterialCommunityIcons name="truck-fast-outline" size={30} color={on ? colors.primary : colors.textMuted} />
              ) : (
                <Ionicons name="storefront-outline" size={28} color={on ? colors.primary : colors.textMuted} />
              )}
              <Text variant="label">{label}</Text>
              <Text variant="small" center>{text}</Text>
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  icon: { width: 52, height: 52, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 8 },
  stepBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  option: { flex: 1, alignItems: 'center', gap: 6, padding: 18, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  optionOn: { borderColor: colors.accent, backgroundColor: colors.primaryTint },
  medChip: { paddingHorizontal: 14, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, justifyContent: 'center' },
  medChipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
});
