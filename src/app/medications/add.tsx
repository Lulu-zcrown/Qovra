import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, TextLink } from '@/components/Button';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { Chip, TimeField } from '@/components/Pickers';
import { Header, Screen } from '@/components/Screen';
import { BigButton } from '@/components/Flow';
import { InfoSheet, Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { formatTime, WEEKDAY_NAMES } from '@/lib/dates';
import { uuid } from '@/lib/secure';
import { useStore } from '@/lib/store';
import type { Medication } from '@/lib/types';
import { colors, fonts, radius } from '@/theme/tokens';

const TIMINGS = ['After Meal', 'Before Meal', 'With Food', 'Any Time'];
const UNITS = ['Capsule', 'Tablet', 'Pill', 'ml'];
const FREQ = ['Once a day', 'Twice a day', 'Three times a day', 'Four times a day'];
const DEFAULT_TIMES = [['08:00'], ['08:00', '20:00'], ['08:00', '14:00', '20:00'], ['06:00', '12:00', '18:00', '22:00']];

export default function AddMedicine() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { medications, upsert, remove, profile } = useStore();
  const existing = medications.find((m) => m.id === id);
  const [step, setStep] = useState<'details' | 'alarm'>('details');
  const [photo, setPhoto] = useState<string>();
  const [uploadInfo, setUploadInfo] = useState(false);
  const [allSet, setAllSet] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    name: existing?.name ?? '',
    dose: existing?.dose ?? '',
    perBox: existing ? String(existing.perBox) : '',
    remaining: existing ? String(existing.remaining) : '',
    forWhom: existing?.forWhom ?? 'Myself',
    instructions: existing?.instructions ?? '',
    unit: existing?.unit ?? 'Capsule',
    timing: existing?.timing ?? 'After Meal',
  });
  const [quantity, setQuantity] = useState(existing?.quantity ?? 1);
  const [times, setTimes] = useState<string[]>(existing?.times ?? ['08:00']);
  const [repeat, setRepeat] = useState<'daily' | 'weekly' | 'monthly'>(
    existing?.monthDay ? 'monthly' : (existing?.days.length ?? 0) > 0 && (existing?.days.length ?? 0) < 7 ? 'weekly' : 'daily',
  );
  const monthDay = existing?.monthDay ?? new Date().getDate();
  const [freqOpen, setFreqOpen] = useState(false);
  const [timesOpen, setTimesOpen] = useState(false);
  const [days, setDays] = useState<number[]>(existing?.days.length ? existing.days : [1, 3, 5]);

  const set = (k: keyof typeof form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
  };

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (!res.canceled) {
      setPhoto(res.assets[0].uri);
      setUploadInfo(true);
    }
  };

  const toAlarm = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Enter the medicine name.';
    if (!form.dose.trim()) e.dose = 'Enter the dose, for example 300mg.';
    if (!(Number(form.perBox) > 0)) e.perBox = 'Enter how many come in a box.';
    if (form.remaining === '' || Number(form.remaining) < 0) e.remaining = 'Enter how many you have left.';
    setErrors(e);
    if (!Object.keys(e).length) setStep('alarm');
  };

  const save = async (another = false) => {
    const med: Medication = {
      id: existing?.id ?? uuid(),
      name: form.name.trim(),
      dose: form.dose.trim(),
      unit: form.unit,
      quantity,
      perBox: Number(form.perBox),
      remaining: Number(form.remaining),
      forWhom: form.forWhom.trim() || 'Myself',
      timing: form.timing,
      instructions: form.instructions.trim() || undefined,
      times: [...times].sort(),
      days: repeat === 'weekly' ? [...days].sort() : [],
      monthDay: repeat === 'monthly' ? monthDay : undefined,
      active: true,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    await upsert('medications', med);
    if (another) {
      setForm((f) => ({ ...f, name: '', dose: '', perBox: '', remaining: '', instructions: '' }));
      setPhoto(undefined);
      setStep('details');
      return;
    }
    setAllSet(true);
    setTimeout(() => router.replace('/medications'), 1400);
  };

  const setFrequency = (n: number) => {
    setTimes((cur) => (cur.length === n ? cur : DEFAULT_TIMES[n - 1].map((t, i) => cur[i] ?? t)));
  };

  if (step === 'alarm') {
    const D = WEEKDAY_NAMES;
    const dayOrder = [1, 2, 3, 4, 5, 6, 0];
    const dayLabel = (i: number) => (D[i].startsWith('Tu') ? 'Tues' : D[i].startsWith('Th') ? 'Thurs' : D[i].slice(0, 3));
    return (
      <Screen
        footer={
          <View>
            {allSet ? (
              <View style={styles.toast} accessibilityLiveRegion="polite">
                <Text style={styles.toastText}>ALL SET!</Text>
              </View>
            ) : null}
            <BigButton title="Done" onPress={() => save()} disabled={repeat === 'weekly' && days.length === 0} />
          </View>
        }
      >
        <View style={styles.topRow}>
          <Pressable onPress={() => setStep('details')} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.topLink}>Cancel</Text>
          </Pressable>
          <Text style={styles.topTitle}>Add reminder</Text>
          <Pressable onPress={() => save()} accessibilityRole="button" hitSlop={8} disabled={repeat === 'weekly' && days.length === 0}>
            <Text style={[styles.topLink, { color: colors.primary }]}>Done</Text>
          </Pressable>
        </View>

        <View style={styles.uploadRow}>
          {photo ? <Image source={{ uri: photo }} style={styles.thumb} /> : null}
          <Text style={styles.uploadText}>Upload Medicine Automatically</Text>
          <Pressable onPress={pickPhoto} style={styles.uploadBtn} accessibilityRole="button">
            <Text style={styles.uploadBtnText}>Upload</Text>
          </Pressable>
        </View>

        <Pressable onPress={() => setTimesOpen(true)} accessibilityRole="button" style={{ marginTop: 18, marginBottom: 8 }}>
          <Text style={styles.timeLink}>Reminder time · {times.map(formatTime).join(', ')} · tap to change</Text>
        </Pressable>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Add New Medicines</Text>
          <View style={styles.medRow}>
            <View style={styles.pill}>
              <MaterialCommunityIcons name="pill" size={20} color="#6B7A90" />
            </View>
            <View style={{ gap: 4 }}>
              <Text style={styles.medText}>
                {form.name} {form.dose}
              </Text>
              <Text style={styles.medText}>How many per box: {form.perBox}</Text>
              <Text style={styles.medText}>How many left: {form.remaining}</Text>
            </View>
          </View>
          {!existing ? (
            <Pressable
              onPress={() => save(true)}
              style={styles.outlineBtn}
              accessibilityRole="button"
              accessibilityHint="Saves this medicine and starts a new one"
            >
              <Text style={styles.outlineText}>Add More</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={[styles.card, { marginTop: 22 }]}>
          <Text style={[styles.cardTitle, { marginBottom: 20 }]}>Set alarm · days apply to Weekly</Text>
          <View style={styles.choiceRow}>
            {(['daily', 'weekly', 'monthly'] as const).map((r) => {
              const on = repeat === r;
              return (
                <Pressable
                  key={r}
                  onPress={() => setRepeat(r)}
                  style={[styles.choice, on && styles.choiceOn]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                >
                  <Text style={styles.choiceText}>{r[0].toUpperCase() + r.slice(1)}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.dayGrid}>
            {dayOrder.map((i) => {
              const on = repeat === 'weekly' && days.includes(i);
              return (
                <Pressable
                  key={i}
                  onPress={() => {
                    setRepeat('weekly');
                    setDays(repeat !== 'weekly' ? [i] : on ? days.filter((x) => x !== i) : [...days, i]);
                  }}
                  style={[styles.day, on && styles.choiceOn]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={D[i]}
                >
                  <Text style={styles.choiceText}>{dayLabel(i)}</Text>
                </Pressable>
              );
            })}
          </View>
          {repeat === 'monthly' ? <Text style={styles.note}>Reminds you on day {monthDay} of each month.</Text> : null}
        </View>

        <View style={[styles.card, { marginTop: 28 }]}>
          <Text style={styles.label}>Quantity to be taken</Text>
          <View style={styles.choiceRow}>
            <Pressable onPress={() => setQuantity(Math.min(10, quantity + 1))} style={styles.choice} accessibilityRole="button" accessibilityLabel="More">
              <Text style={styles.choiceText}>+</Text>
            </Pressable>
            <View style={styles.choice}>
              <Text style={styles.choiceText} accessibilityLabel={`${quantity} ${form.unit}`}>
                {quantity}
              </Text>
            </View>
            <Pressable onPress={() => setQuantity(Math.max(1, quantity - 1))} style={styles.choice} accessibilityRole="button" accessibilityLabel="Fewer">
              <Text style={styles.choiceText}>–</Text>
            </Pressable>
          </View>
          <Text style={[styles.label, { marginTop: 18 }]}>How many times in a day?</Text>
          <Pressable
            onPress={() => setFreqOpen(true)}
            style={styles.select}
            accessibilityRole="button"
            accessibilityLabel={`How many times in a day? ${FREQ[times.length - 1]}`}
          >
            <Text style={styles.selectText}>{FREQ[times.length - 1]}</Text>
          </Pressable>
        </View>

        <Sheet visible={freqOpen} onClose={() => setFreqOpen(false)}>
          <Text style={styles.sheetTitle}>How many times in a day?</Text>
          <View style={{ gap: 10 }}>
            {FREQ.map((f, i) => (
              <Chip
                key={f}
                label={f}
                wide
                active={times.length === i + 1}
                onPress={() => {
                  setFrequency(i + 1);
                  setFreqOpen(false);
                }}
              />
            ))}
          </View>
        </Sheet>
        <Sheet visible={timesOpen} onClose={() => setTimesOpen(false)}>
          <Text style={styles.sheetTitle}>Reminder time</Text>
          <View style={{ gap: 12 }}>
            {times.map((t, i) => (
              <View key={i} style={styles.timeRow}>
                <Ionicons name="alarm-outline" size={20} color={colors.primary} />
                <Text variant="bodyStrong" style={{ flex: 1 }}>
                  Reminder {i + 1}
                </Text>
                <TimeField value={t} onChange={(v) => setTimes(times.map((x, j) => (j === i ? v : x)))} label={`Reminder ${i + 1}`} />
              </View>
            ))}
          </View>
          <BigButton title="Done" onPress={() => setTimesOpen(false)} style={{ marginTop: 20 }} />
        </Sheet>
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <View style={{ gap: 12 }}>
          <Button title={existing ? 'Next: reminders' : 'Now Let us SET ALARM'} onPress={toAlarm} />
          <TextLink title="Cancel" color={colors.textMuted} onPress={() => router.back()} />
        </View>
      }
    >
      <Header title={existing ? 'Edit medicine' : 'Add Medicine'} />
      {!existing ? (
        <>
          <Card style={styles.upload}>
            {photo ? (
              <Image source={{ uri: photo }} style={styles.thumb} />
            ) : (
              <View style={styles.uploadIcon}>
                <Ionicons name="camera-outline" size={22} color={colors.primary} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text variant="label">Upload Medicine Automatically</Text>
              <Text variant="small">Add a photo of the medicine label.</Text>
            </View>
            <Button title="Upload" compact onPress={pickPhoto} />
          </Card>
          <Text variant="smallStrong" center style={{ marginVertical: 16 }}>
            or
          </Text>
        </>
      ) : null}
      <Text variant="heading" style={{ marginBottom: 16 }}>
        Add New Medicines
      </Text>
      <View style={{ gap: 18 }}>
        <Field label="Medicine" placeholder="Ibuprofen" value={form.name} onChangeText={set('name')} error={errors.name} />
        <Field label="Dose" placeholder="300mg" value={form.dose} onChangeText={set('dose')} error={errors.dose} />
        <View>
          <Text variant="label" style={{ marginBottom: 8 }}>
            Form
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {UNITS.map((u) => (
              <Chip key={u} label={u} wide active={form.unit === u} onPress={() => set('unit')(u)} />
            ))}
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field
            containerStyle={{ flex: 1 }}
            label="How many per box?"
            placeholder="30"
            keyboardType="number-pad"
            value={form.perBox}
            onChangeText={set('perBox')}
            error={errors.perBox}
          />
          <Field
            containerStyle={{ flex: 1 }}
            label="How many left?"
            placeholder="10"
            keyboardType="number-pad"
            value={form.remaining}
            onChangeText={set('remaining')}
            error={errors.remaining}
          />
        </View>
        <Field label="Who is it for?" placeholder="Myself" value={form.forWhom} onChangeText={set('forWhom')} />
        <View>
          <Text variant="label" style={{ marginBottom: 8 }}>
            When to take it
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {TIMINGS.map((t) => (
              <Chip key={t} label={t} wide active={form.timing === t} onPress={() => set('timing')(t)} />
            ))}
          </View>
        </View>
        <Field
          label="Instructions (optional)"
          placeholder="Take with water, avoid alcohol."
          value={form.instructions}
          onChangeText={set('instructions')}
          multiline
        />
      </View>
      {existing ? (
        <View style={{ marginTop: 24 }}>
          <Button title="Remove this medicine" variant="danger" onPress={() => setConfirmDelete(true)} />
        </View>
      ) : null}
      <InfoSheet
        visible={uploadInfo}
        onClose={() => setUploadInfo(false)}
        title="Photo added"
        body="Automatic label reading is coming soon. For now, please check the details below and fill in anything missing."
        actionLabel="Continue"
      />
      <InfoSheet
        visible={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={`Remove ${existing?.name ?? 'medicine'}?`}
        body="Its reminders will stop. Your dose history stays in your records."
        actionLabel="Remove"
        destructive
        onAction={async () => {
          if (existing) await remove('medications', existing.id);
          setConfirmDelete(false);
          router.replace('/medications');
        }}
        secondaryLabel="Keep it"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  upload: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  uploadIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  thumb: { width: 44, height: 44, borderRadius: 12 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 34, marginBottom: 20, paddingHorizontal: 2 },
  topLink: { fontFamily: fonts.regular, fontSize: 13, color: '#16363D' },
  topTitle: { fontFamily: fonts.semibold, fontSize: 19, color: '#16363D' },
  uploadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#DDE7E8',
    paddingLeft: 16,
    paddingRight: 13,
    paddingVertical: 12,
  },
  uploadText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: '#16363D' },
  uploadBtn: { backgroundColor: colors.accent, borderRadius: 16, paddingHorizontal: 17, height: 36, justifyContent: 'center' },
  uploadBtnText: { fontFamily: fonts.regular, fontSize: 14, color: colors.white },
  timeLink: { fontFamily: fonts.semibold, fontSize: 12, color: colors.primary },
  card: {
    backgroundColor: colors.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#DDE7E8',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 20,
    marginHorizontal: 3,
  },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 15, color: '#16363D' },
  medRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 26, marginBottom: 26 },
  pill: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: '#DDE3E8',
    backgroundColor: '#F7F9FA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  medText: { fontFamily: fonts.regular, fontSize: 13.5, color: '#16363D' },
  outlineBtn: { height: 42, borderRadius: 16, borderWidth: 1, borderColor: '#DDE7E8', alignItems: 'center', justifyContent: 'center' },
  outlineText: { fontFamily: fonts.regular, fontSize: 13, color: colors.primary },
  choiceRow: { flexDirection: 'row', gap: 11 },
  choice: {
    flex: 1,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DDE7E8',
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceOn: { backgroundColor: '#E7F2F3', borderColor: colors.primary },
  choiceText: { fontFamily: fonts.regular, fontSize: 13.5, letterSpacing: 0.6, color: colors.primary },
  dayGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 11, marginTop: 16, rowGap: 10 },
  day: {
    width: '22%',
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DDE7E8',
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: { fontFamily: fonts.regular, fontSize: 11, color: '#61777D', marginTop: 10 },
  label: { fontFamily: fonts.regular, fontSize: 13, color: '#16363D', marginBottom: 14 },
  select: { height: 46, borderRadius: 16, borderWidth: 1, borderColor: '#DDE7E8', justifyContent: 'center', paddingHorizontal: 16 },
  selectText: { fontFamily: fonts.regular, fontSize: 14, letterSpacing: 0.6, color: colors.primary },
  sheetTitle: { fontFamily: fonts.semibold, fontSize: 18, color: '#16363D', marginBottom: 14 },
  toast: { height: 75, marginBottom: 14, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  toastText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
});
