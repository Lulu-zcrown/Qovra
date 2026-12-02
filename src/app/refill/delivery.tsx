import { router, useLocalSearchParams } from 'expo-router';
import { ComponentRef, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { BackLink, BigButton, Box, PageTitle, Pair } from '@/components/Flow';
import { Calendar, Chip } from '@/components/Pickers';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { formatTime, mediumDate, pad, slashDate } from '@/lib/dates';
import { nextOrderCode } from '@/lib/orders';
import { uuid } from '@/lib/secure';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/theme/tokens';

const PACKS = 2;
const slots = Array.from({ length: 19 }, (_, i) => `${pad(9 + Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`);

// "REFILL-1" (details form) then "REFILL-2" (summary and confirm).
export default function DeliveryRequest() {
  const { meds, medId } = useLocalSearchParams<{ meds?: string; medId?: string }>();
  const { medications, profile, orders, upsert, updateProfile } = useStore();
  const ids = (meds ?? medId ?? '').split(',').filter(Boolean);
  const chosen = medications.filter((m) => ids.includes(m.id));
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const [date, setDate] = useState(tomorrow);
  const [time, setTime] = useState('12:00');
  const [address, setAddress] = useState(profile?.address ?? '');
  const [editing, setEditing] = useState(!profile?.address);
  const [error, setError] = useState<string>();
  const [step, setStep] = useState<'form' | 'summary'>('form');
  const [track, setTrack] = useState(true);
  const [picker, setPicker] = useState<'date' | 'time' | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  if (!chosen.length || !profile) return null;

  const who = `${profile.alias} · ${profile.anonymous ? 'Anonymous' : profile.name.split(' ')[0]}`;
  const medsLabel = chosen.map((m) => `${m.name} ${m.dose}`).join(', ');
  const valid = address.trim().length >= 6;

  const confirmAddress = async () => {
    if (!valid) return setError('Enter the address we should deliver to.');
    setEditing(false);
    setError(undefined);
    await updateProfile({ address: address.trim() });
  };

  const proceed = () => {
    if (!valid) return setError('Enter the address we should deliver to.');
    setStep('summary');
  };

  const submit = async () => {
    setBusy(true);
    const [h, m] = time.split(':').map(Number);
    const when = new Date(date);
    when.setHours(h, m, 0, 0);
    const id = uuid();
    await upsert('orders', {
      id,
      code: nextOrderCode(orders),
      medicationId: chosen[0].id,
      medicationName: medsLabel,
      packs: PACKS,
      method: 'delivery',
      pharmacyId: 'lekki',
      address: address.trim(),
      scheduledFor: when.toISOString(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    if (!profile.address) await updateProfile({ address: address.trim() });
    setBusy(false);
    router.replace(track ? { pathname: '/orders/[id]/track', params: { id } } : { pathname: '/orders/[id]', params: { id } });
  };

  if (step === 'summary') {
    return (
      <Screen
        footer={
          <View style={{ gap: 20 }}>
            <BigButton title="Confirm Delivery Request" onPress={submit} disabled={busy} />
            <Pressable style={styles.trackRow} onPress={() => setTrack(!track)} accessibilityRole="switch" accessibilityState={{ checked: track }}>
              <Text style={styles.trackText}>Do you want to track your{'\n'}Request?</Text>
              <View style={[styles.trackDot, !track && styles.trackOff]} />
            </Pressable>
          </View>
        }
      >
        <BackLink onPress={() => setStep('form')} />
        <PageTitle>Refill Request</PageTitle>
        <Box style={styles.summary}>
          <Pair label="Requested medication" value={`${medsLabel} · ${PACKS} packs`} />
          <Pair label="Nickname / ID" value={who} />
          <Pair label="Delivery address" value={address.trim()} />
          <Pair label="Preferred delivery" value={`${mediumDate(date)} · ${formatTime(time)}`} />
        </Box>
      </Screen>
    );
  }

  return (
    <Screen footer={<BigButton title="Proceed" onPress={proceed} />}>
      <BackLink fallback="/medications" />
      <PageTitle>Refill Request</PageTitle>

      <Box style={styles.field}>
        <Text style={styles.fieldText}>{who}</Text>
      </Box>
      <Box style={[styles.field, { marginTop: 16 }, editing && { borderColor: colors.accent }, error && { borderColor: colors.danger }]}>
        <TextInput
          ref={input}
          value={address}
          editable={editing}
          onChangeText={(t) => {
            setAddress(t);
            setError(undefined);
          }}
          placeholder="Enter your delivery address"
          placeholderTextColor="#94A3B8"
          style={[styles.fieldText, styles.input]}
          accessibilityLabel="Delivery address"
        />
      </Box>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.links}>
        <Pressable onPress={confirmAddress} accessibilityRole="button" hitSlop={8}>
          <Text style={[styles.link, !editing && { color: colors.success }]}>{editing ? 'confirm' : 'confirmed ✓'}</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setEditing(true);
            setTimeout(() => input.current?.focus(), 50);
          }}
          accessibilityRole="button"
          hitSlop={8}
        >
          <Text style={styles.link}>change</Text>
        </Pressable>
      </View>

      <View style={styles.when}>
        <Pressable style={styles.whenBox} onPress={() => setPicker('date')} accessibilityRole="button" accessibilityLabel={`Delivery date ${mediumDate(date)}`}>
          <Text style={styles.fieldText}>{slashDate(date)}</Text>
        </Pressable>
        <Pressable style={styles.whenBox} onPress={() => setPicker('time')} accessibilityRole="button" accessibilityLabel={`Delivery time ${formatTime(time)}`}>
          <Text style={styles.fieldText}>{formatTime(time).replace(' ', '')}</Text>
        </Pressable>
      </View>

      <Sheet visible={picker === 'date'} onClose={() => setPicker(null)}>
        <Text style={styles.sheetTitle}>Preferred delivery date</Text>
        <Calendar
          value={date}
          minDate={new Date()}
          onChange={(d) => {
            setDate(d);
            setPicker(null);
          }}
        />
      </Sheet>
      <Sheet visible={picker === 'time'} onClose={() => setPicker(null)}>
        <Text style={styles.sheetTitle}>Preferred delivery time</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {slots.map((s) => (
            <Chip
              key={s}
              label={formatTime(s)}
              active={s === time}
              onPress={() => {
                setTime(s);
                setPicker(null);
              }}
            />
          ))}
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  field: { height: 56, justifyContent: 'center', paddingHorizontal: 16 },
  fieldText: { fontFamily: fonts.regular, fontSize: 14, letterSpacing: 0.6, color: '#16363D' },
  input: { height: 54, outlineStyle: 'none' } as object,
  error: { fontFamily: fonts.regular, fontSize: 12, color: colors.danger, marginTop: 6 },
  links: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 22, paddingHorizontal: 0 },
  link: { fontFamily: fonts.regular, fontSize: 14, letterSpacing: 0.6, color: colors.primary },
  when: { flexDirection: 'row', gap: 15, marginTop: 30 },
  whenBox: {
    flex: 1,
    height: 56,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#DDE7E8',
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summary: { paddingHorizontal: 21, paddingTop: 22, paddingBottom: 2 },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#DDE7E8',
    paddingLeft: 16,
    paddingRight: 52,
    paddingVertical: 10,
  },
  trackText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: '#16363D' },
  trackDot: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.accent },
  trackOff: { backgroundColor: colors.white, borderWidth: 2, borderColor: '#C9D7D9' },
  sheetTitle: { fontFamily: fonts.semibold, fontSize: 18, color: '#16363D', marginBottom: 14 },
});
