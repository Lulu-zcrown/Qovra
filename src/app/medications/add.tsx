import { Ionicons } from '@expo/vector-icons';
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
import { InfoSheet, Popup } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { WEEKDAY_NAMES } from '@/lib/dates';
import { uuid } from '@/lib/secure';
import { useStore } from '@/lib/store';
import type { Medication } from '@/lib/types';
import { colors, radius } from '@/theme/tokens';

const TIMINGS = ['After Meal', 'Before Meal', 'With Food', 'Any Time'];
const UNITS = ['Capsule', 'Tablet', 'Pill', 'ml'];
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
  const [weekly, setWeekly] = useState((existing?.days.length ?? 0) > 0 && (existing?.days.length ?? 0) < 7);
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

  const save = async () => {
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
      days: weekly ? [...days].sort() : [],
      active: true,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    await upsert('medications', med);
    setAllSet(true);
  };

  const setFrequency = (n: number) => {
    setTimes((cur) => (cur.length === n ? cur : DEFAULT_TIMES[n - 1].map((t, i) => cur[i] ?? t)));
  };

  if (step === 'alarm') {
    return (
      <Screen footer={<Button title="Done" onPress={save} disabled={weekly && days.length === 0} />}>
        <Header title="Add reminder" onBack={() => setStep('details')} />
        <Card style={{ marginBottom: 24, gap: 4 }}>
          <Text variant="heading">{form.name} {form.dose}</Text>
          <Text variant="small">How many per box: {form.perBox} · How many left: {form.remaining}</Text>
        </Card>

        <Text variant="label" style={{ marginBottom: 10 }}>Set alarm · days apply to</Text>
        <View style={styles.segment}>
          {(['Daily', 'Weekly'] as const).map((r) => {
            const active = (r === 'Weekly') === weekly;
            return (
              <Pressable key={r} onPress={() => setWeekly(r === 'Weekly')} style={[styles.segItem, active && styles.segActive]} accessibilityRole="radio" accessibilityState={{ selected: active }}>
                <Text variant="label" color={active ? colors.white : colors.textMuted}>{r}</Text>
              </Pressable>
            );
          })}
        </View>
        {weekly ? (
          <View style={styles.days}>
            {WEEKDAY_NAMES.map((d, i) => {
              const on = days.includes(i);
              return (
                <Pressable
                  key={d}
                  onPress={() => setDays(on ? days.filter((x) => x !== i) : [...days, i])}
                  style={[styles.dayChip, on && styles.dayOn]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={d}>
                  <Text variant="label" color={on ? colors.white : colors.text}>{d.slice(0, 3)}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <Text variant="label" style={{ marginTop: 24, marginBottom: 10 }}>Quantity to be taken</Text>
        <View style={styles.stepper}>
          <Pressable onPress={() => setQuantity(Math.max(1, quantity - 1))} style={styles.stepBtn} accessibilityLabel="Fewer">
            <Ionicons name="remove" size={20} color={colors.primary} />
          </Pressable>
          <Text variant="heading" style={{ minWidth: 120, textAlign: 'center' }}>
            {quantity} {form.unit}{quantity > 1 ? 's' : ''}
          </Text>
          <Pressable onPress={() => setQuantity(Math.min(10, quantity + 1))} style={styles.stepBtn} accessibilityLabel="More">
            <Ionicons name="add" size={20} color={colors.primary} />
          </Pressable>
        </View>

        <Text variant="label" style={{ marginTop: 24, marginBottom: 10 }}>How many times in a day?</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[1, 2, 3, 4].map((n) => (
            <Chip key={n} label={`${n}x`} active={times.length === n} onPress={() => setFrequency(n)} />
          ))}
        </View>
        <View style={{ gap: 12, marginTop: 20 }}>
          {times.map((t, i) => (
            <View key={i} style={styles.timeRow}>
              <Ionicons name="alarm-outline" size={20} color={colors.primary} />
              <Text variant="bodyStrong" style={{ flex: 1 }}>Reminder {i + 1}</Text>
              <TimeField value={t} onChange={(v) => setTimes(times.map((x, j) => (j === i ? v : x)))} label={`Reminder ${i + 1}`} />
            </View>
          ))}
        </View>
        <Popup
          visible={allSet}
          title="ALL SET! ✅"
          actionLabel="Done"
          onClose={() => {
            setAllSet(false);
            router.replace('/medications');
          }}>
          <Text variant="body" center style={{ marginTop: 8 }}>
            {profile?.notificationPrefs.medication === false
              ? 'Your schedule is saved. Medication reminders are turned off in your notification settings.'
              : 'We’ll remind you when it’s time. Reminders never show your medicine’s name.'}
          </Text>
        </Popup>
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
      }>
      <Header title={existing ? 'Edit medicine' : 'Add Medicine'} />
      {!existing ? (
        <>
          <Card style={styles.upload}>
            {photo ? <Image source={{ uri: photo }} style={styles.thumb} /> : (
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
          <Text variant="smallStrong" center style={{ marginVertical: 16 }}>or</Text>
        </>
      ) : null}
      <Text variant="heading" style={{ marginBottom: 16 }}>Add New Medicines</Text>
      <View style={{ gap: 18 }}>
        <Field label="Medicine" placeholder="Ibuprofen" value={form.name} onChangeText={set('name')} error={errors.name} />
        <Field label="Dose" placeholder="300mg" value={form.dose} onChangeText={set('dose')} error={errors.dose} />
        <View>
          <Text variant="label" style={{ marginBottom: 8 }}>Form</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {UNITS.map((u) => <Chip key={u} label={u} wide active={form.unit === u} onPress={() => set('unit')(u)} />)}
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field containerStyle={{ flex: 1 }} label="How many per box?" placeholder="30" keyboardType="number-pad" value={form.perBox} onChangeText={set('perBox')} error={errors.perBox} />
          <Field containerStyle={{ flex: 1 }} label="How many left?" placeholder="10" keyboardType="number-pad" value={form.remaining} onChangeText={set('remaining')} error={errors.remaining} />
        </View>
        <Field label="Who is it for?" placeholder="Myself" value={form.forWhom} onChangeText={set('forWhom')} />
        <View>
          <Text variant="label" style={{ marginBottom: 8 }}>When to take it</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {TIMINGS.map((t) => <Chip key={t} label={t} wide active={form.timing === t} onPress={() => set('timing')(t)} />)}
          </View>
        </View>
        <Field label="Instructions (optional)" placeholder="Take with water, avoid alcohol." value={form.instructions} onChangeText={set('instructions')} multiline />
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
  segment: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 4 },
  segItem: { flex: 1, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segActive: { backgroundColor: colors.primary },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  dayChip: { width: 56, height: 40, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 8 },
  stepBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 12 },
});
