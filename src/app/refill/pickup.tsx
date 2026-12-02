import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BackLink, BigButton, Box, PageTitle, Pair, SoftButton } from '@/components/Flow';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { pharmacies } from '@/data/catalog';
import { nextOrderCode } from '@/lib/orders';
import { uuid } from '@/lib/secure';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/theme/tokens';

const PACKS = 2;

// "PICK UP" (choose a pharmacy), "PICK UP-1" (confirm) and "PICK UP-2" (thank you).
export default function PickupRequest() {
  const { meds, medId } = useLocalSearchParams<{ meds?: string; medId?: string }>();
  const { medications, orders, upsert } = useStore();
  const ids = (meds ?? medId ?? '').split(',').filter(Boolean);
  const chosen = medications.filter((m) => ids.includes(m.id));
  const [selected, setSelected] = useState<string>(pharmacies[0].id);
  const [step, setStep] = useState<'choose' | 'confirm' | 'done'>('choose');
  const [busy, setBusy] = useState(false);
  const [noPicked, setNoPicked] = useState({ loc: false, delivery: false });
  if (!chosen.length) return null;
  const pharmacy = pharmacies.find((p) => p.id === selected) ?? pharmacies[0];
  const medsLabel = chosen.map((m) => `${m.name} ${m.dose}`).join(', ');

  const submit = async () => {
    setBusy(true);
    const when = new Date();
    when.setDate(when.getDate() + pharmacy.dayOffset);
    const [h, m] = pharmacy.time.split(':').map(Number);
    when.setHours(h, m, 0, 0);
    await upsert('orders', {
      id: uuid(),
      code: nextOrderCode(orders),
      medicationId: chosen[0].id,
      medicationName: medsLabel,
      packs: PACKS,
      method: 'pickup',
      pharmacyId: pharmacy.id,
      address: pharmacy.address,
      scheduledFor: when.toISOString(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    setBusy(false);
    setStep('done');
  };

  if (step === 'done') {
    return (
      <Screen scroll={false} footer={<BigButton title="THANK YOU." upper onPress={() => router.replace('/delivery')} />}>
        <Text style={styles.expect}>WE WILL BE EXPECTING YOU!</Text>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Image source={require('@/assets/images/design/nurse.jpg')} style={styles.nurse} contentFit="contain" accessibilityLabel="Smiling nurse" />
        </View>
      </Screen>
    );
  }

  if (step === 'confirm') {
    return (
      <Screen footer={<BigButton title="DONE!" upper onPress={submit} disabled={busy} />}>
        <BackLink onPress={() => setStep('choose')} />
        <PageTitle style={{ textTransform: 'uppercase' }}>Confirm Pick Up</PageTitle>
        <Box style={styles.summary}>
          <Pair label="Pharmacy" value={pharmacy.name} />
          <Pair label="Medication" value={`${medsLabel} · ${PACKS} packs`} />
          <Pair label="Location" value={pharmacy.address} />
          <Pair label="Pickup" value={pharmacy.slot.replace(', ', ' · ').replace(/(\d) (am|pm)/, (_, d, ap) => `${d} ${ap.toUpperCase()}`)} />
        </Box>
        <Text style={styles.question}>Would you want to change location of pick up?</Text>
        <View style={styles.yesNo}>
          <SoftButton title="YES" onPress={() => setStep('choose')} style={styles.yn} />
          <SoftButton title="NO" onPress={() => setNoPicked({ ...noPicked, loc: true })} style={[styles.yn, noPicked.loc && styles.ynOn]} />
        </View>
        <Text style={styles.question}>Would you want a Delivery?</Text>
        <View style={styles.yesNo}>
          <SoftButton
            title="YES"
            onPress={() => router.replace({ pathname: '/refill/delivery', params: { meds: chosen.map((m) => m.id).join(',') } })}
            style={styles.yn}
          />
          <SoftButton title="NO" onPress={() => setNoPicked({ ...noPicked, delivery: true })} style={[styles.yn, noPicked.delivery && styles.ynOn]} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen footer={<BigButton title="CONFIRM PICK UP REQUEST" upper onPress={() => setStep('confirm')} />}>
      <BackLink />
      <PageTitle>Pick Up Request</PageTitle>
      {pharmacies.map((p) => {
        const on = selected === p.id;
        return (
          <View key={p.id}>
            <Pressable
              onPress={() => setSelected(p.id)}
              style={[styles.card, on && styles.cardOn]}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
            >
              <View style={styles.pill}>
                <MaterialCommunityIcons name="pill" size={22} color="#6B7A90" />
              </View>
              <View style={{ flex: 1, paddingTop: 10 }}>
                <Text style={styles.name} numberOfLines={1}>
                  {p.name}
                </Text>
                <Text style={styles.med} numberOfLines={1}>
                  {medsLabel}
                </Text>
              </View>
              <View style={styles.chip}>
                <Text style={styles.chipText}>Available</Text>
              </View>
            </Pressable>
            <Text style={styles.slot}>{p.slot}</Text>
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    minHeight: 102,
    backgroundColor: colors.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#DDE7E8',
    paddingLeft: 16,
    paddingRight: 15,
    paddingTop: 17,
    paddingBottom: 16,
  },
  cardOn: { borderWidth: 2, borderColor: colors.primary },
  pill: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#DDE3E8',
    backgroundColor: '#F7F9FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    marginRight: 11,
  },
  name: { fontFamily: fonts.semibold, fontSize: 13.5, color: '#16363D' },
  med: { fontFamily: fonts.regular, fontSize: 12, color: '#61777D', marginTop: 8 },
  chip: { backgroundColor: '#E8F3F3', borderRadius: 10, paddingHorizontal: 15, paddingVertical: 7, marginLeft: 6 },
  chipText: { fontFamily: fonts.regular, fontSize: 12, color: colors.primary },
  slot: { fontFamily: fonts.regular, fontSize: 12, color: '#61777D', marginTop: 14, marginBottom: 20 },
  summary: { paddingHorizontal: 21, paddingTop: 22, paddingBottom: 50 },
  question: { fontFamily: fonts.regular, fontSize: 14, color: '#16363D', marginTop: 28, marginBottom: 14 },
  yesNo: { flexDirection: 'row', gap: 13 },
  yn: { flex: 1 },
  ynOn: { borderColor: colors.primary, borderWidth: 1.5 },
  expect: { fontFamily: fonts.semibold, fontSize: 24, lineHeight: 32, color: '#16363D', textAlign: 'center', marginTop: 110, paddingHorizontal: 20 },
  nurse: { width: 180, height: 370 },
});
