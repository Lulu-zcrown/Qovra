import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BackLink, BigButton } from '@/components/Flow';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/theme/tokens';

// "REFILL" frame: a grid of your medicines, each with a Refill button,
// then Delivery or Pick Up at the bottom.
export default function RefillRequest() {
  const { medId } = useLocalSearchParams<{ medId: string }>();
  const { medications } = useStore();
  const [picked, setPicked] = useState<string[]>(() => (medications.some((m) => m.id === medId) ? [medId] : []));

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const go = (pathname: '/refill/delivery' | '/refill/pickup') => router.push({ pathname, params: { meds: picked.join(',') } });

  return (
    <Screen>
      <View style={styles.head}>
        <BackLink fallback="/medications" />
        <Text style={styles.title}>Refill Request</Text>
      </View>

      {medications.length === 0 ? (
        <View style={{ gap: 20, marginTop: 20 }}>
          <Text style={styles.empty}>Add a medicine first, then you can request refills.</Text>
          <BigButton title="Add a medicine" onPress={() => router.replace('/medications/add')} />
        </View>
      ) : (
        <>
          <View style={styles.grid}>
            {medications.map((m) => {
              const on = picked.includes(m.id);
              return (
                <View key={m.id} style={[styles.card, on && styles.cardOn]}>
                  <View style={styles.pill}>
                    <MaterialCommunityIcons name="pill" size={15} color="#6B7A90" />
                  </View>
                  <Text style={styles.name} numberOfLines={1}>
                    {m.name}
                  </Text>
                  <Text style={styles.dose}>{m.dose}</Text>
                  <Pressable
                    onPress={() => toggle(m.id)}
                    style={[styles.refill, on && styles.refillOn]}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`Refill ${m.name}`}
                  >
                    <Text style={[styles.refillText, on && { color: colors.primary }]}>{on ? '✓ Added' : 'Refill'}</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
          <Text style={styles.hint}>
            {picked.length
              ? `${picked.length} medicine${picked.length > 1 ? 's' : ''} selected. How would you like to get ${picked.length > 1 ? 'them' : 'it'}?`
              : 'Tap Refill on the medicines you need.'}
          </Text>
          <View style={styles.methods}>
            <Pressable
              style={[styles.method, !picked.length && { opacity: 0.5 }]}
              disabled={!picked.length}
              onPress={() => go('/refill/delivery')}
              accessibilityRole="button"
            >
              <Text style={styles.methodText}>Delivery</Text>
            </Pressable>
            <Pressable
              style={[styles.method, !picked.length && { opacity: 0.5 }]}
              disabled={!picked.length}
              onPress={() => go('/refill/pickup')}
              accessibilityRole="button"
            >
              <Text style={styles.methodText}>Pick Up</Text>
            </Pressable>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', marginTop: 50, marginBottom: 50 },
  title: { fontFamily: fonts.semibold, fontSize: 24, color: '#16363D', marginLeft: 44, marginTop: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 17 },
  card: {
    width: '48.2%',
    backgroundColor: colors.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#DDE7E8',
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 18,
  },
  cardOn: { borderColor: colors.primary },
  pill: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#DDE3E8',
    backgroundColor: '#F7F9FA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontFamily: fonts.regular, fontSize: 14, color: '#16363D', marginTop: 16 },
  dose: { fontFamily: fonts.regular, fontSize: 12, color: '#61777D', marginTop: 2 },
  refill: { height: 38, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  refillOn: { backgroundColor: colors.primarySoft },
  refillText: { fontFamily: fonts.regular, fontSize: 14, color: colors.white },
  hint: { fontFamily: fonts.regular, fontSize: 12, color: '#61777D', textAlign: 'center', marginTop: 28 },
  methods: { flexDirection: 'row', gap: 14, marginTop: 18 },
  method: { flex: 1, height: 54, borderRadius: 14, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  methodText: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: 0.8, color: colors.primary },
  empty: { fontFamily: fonts.regular, fontSize: 14, color: '#61777D', textAlign: 'center' },
});
