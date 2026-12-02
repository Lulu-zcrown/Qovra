import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Badge, Card } from '@/components/Card';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { dayKey, formatTime, hoursUntil, monthTitle, partOfDay, shortDay, weekOf } from '@/lib/dates';
import { dayState, dosesForDay, findLog, monthProgress, needsRefill, nextDose, ScheduledDose } from '@/lib/meds';
import { uuid } from '@/lib/secure';
import { useStore } from '@/lib/store';
import type { DoseStatus } from '@/lib/types';
import { colors, radius } from '@/theme/tokens';

const PARTS = ['Morning', 'Afternoon', 'Evening'] as const;

export default function Medications() {
  const { medications, doses, upsert, remove } = useStore();
  const [selected, setSelected] = useState(new Date());
  const [part, setPart] = useState<(typeof PARTS)[number]>(partOfDay(`${new Date().getHours()}:00`));
  const today = dayKey(new Date());
  const isToday = dayKey(selected) === today;
  const week = weekOf(selected);
  const progress = monthProgress(medications, doses, selected);
  const scheduled = useMemo(() => dosesForDay(medications, selected), [medications, selected]);
  const next = nextDose(medications, doses);

  // "Current medication": today's earliest dose that hasn't been answered yet, else the latest one logged.
  const current: ScheduledDose | undefined = isToday
    ? scheduled.find((s) => !findLog(doses, s.med.id, s.date, s.time)) ?? scheduled[scheduled.length - 1]
    : undefined;
  const currentLog = current ? findLog(doses, current.med.id, current.date, current.time) : undefined;

  const mark = async (s: ScheduledDose, status: DoseStatus) => {
    const existing = findLog(doses, s.med.id, s.date, s.time);
    const wasTaken = existing?.status === 'taken';
    await upsert('doses', { id: existing?.id ?? uuid(), medicationId: s.med.id, date: s.date, time: s.time, status, at: new Date().toISOString() });
    const delta = (status === 'taken' ? 1 : 0) - (wasTaken ? 1 : 0);
    if (delta) await upsert('medications', { ...s.med, remaining: Math.max(0, s.med.remaining - delta * s.med.quantity) });
  };

  const undo = async (s: ScheduledDose) => {
    const existing = findLog(doses, s.med.id, s.date, s.time);
    if (!existing) return;
    await remove('doses', existing.id);
    if (existing.status === 'taken') await upsert('medications', { ...s.med, remaining: s.med.remaining + s.med.quantity });
  };

  const list = scheduled.filter((s) => partOfDay(s.time) === part);

  return (
    <Screen>
      <Header title="Medications" right={
        <Pressable onPress={() => router.push('/medications/add-reminder')} accessibilityLabel="Add reminder" hitSlop={8}>
          <Ionicons name="add-circle-outline" size={26} color={colors.primary} />
        </Pressable>
      } />

      <Card style={{ gap: 14 }}>
        <View style={styles.rowBetween}>
          <Text variant="label">{monthTitle(selected)}</Text>
          <Text variant="small">Monthly progress</Text>
        </View>
        <View style={styles.week}>
          {week.map((d) => {
            const k = dayKey(d);
            const active = k === dayKey(selected);
            const state = dayState(medications, doses, d);
            return (
              <Pressable
                key={k}
                onPress={() => setSelected(d)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={d.toDateString()}
                style={[styles.day, active && styles.dayActive]}>
                <Text style={styles.dayName} color={active ? colors.white : colors.textMuted}>{shortDay(d)}</Text>
                <Text variant="label" color={active ? colors.white : colors.text}>{d.getDate()}</Text>
                <View
                  style={[
                    styles.dayDot,
                    state === 'done' && { backgroundColor: colors.success },
                    state === 'partial' && { backgroundColor: colors.warning },
                    state === 'missed' && { backgroundColor: colors.danger },
                    active && state === 'none' && { backgroundColor: 'transparent' },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
        <View style={{ gap: 6 }}>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${(progress.completed / progress.total) * 100}%` }]} />
          </View>
          <Text variant="small">{progress.completed} of {progress.total} completed</Text>
        </View>
      </Card>

      {medications.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 10, marginTop: 20, paddingVertical: 28 }}>
          <Ionicons name="medkit-outline" size={36} color={colors.primary} />
          <Text variant="heading">No medications yet</Text>
          <Text variant="body" center>Add your medicine and Qovra will remind you when it’s time.</Text>
          <Button title="Add new medications" onPress={() => router.push('/medications/add')} style={{ alignSelf: 'stretch', marginTop: 8 }} />
        </Card>
      ) : null}

      {current ? (
        <View style={{ marginTop: 24 }}>
          <Text variant="heading" style={{ fontSize: 16, marginBottom: 12 }}>Current medication</Text>
          <Card style={{ gap: 12 }}>
            <View style={styles.rowBetween}>
              <Badge
                label={currentLog ? (currentLog.status === 'taken' ? 'Taken' : 'Skipped') : 'Active'}
                tone={currentLog?.status === 'taken' ? 'success' : currentLog?.status === 'skipped' ? 'warning' : 'info'}
              />
              <Text variant="small">{formatTime(current.time)}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={styles.pill}>
                <Ionicons name="medical" size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="heading">{current.med.name}</Text>
                <Text variant="small">{current.med.dose} · {current.med.quantity} {current.med.unit}{current.med.quantity > 1 ? 's' : ''} · {current.med.timing}</Text>
              </View>
            </View>
            {current.med.instructions ? <Text variant="body">{current.med.instructions}</Text> : null}
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {currentLog ? (
                <Button title="Undo" variant="outline" compact style={{ flex: 1 }} onPress={() => undo(current)} />
              ) : (
                <Button title="Skip" variant="outline" compact style={{ flex: 1 }} onPress={() => mark(current, 'skipped')} />
              )}
              {currentLog?.status !== 'taken' ? (
                <Button title="Taken" compact style={{ flex: 1 }} onPress={() => mark(current, 'taken')} />
              ) : null}
            </View>
          </Card>
        </View>
      ) : null}

      {medications.length > 0 ? (
        <View style={{ marginTop: 24 }}>
          <View style={[styles.rowBetween, { marginBottom: 12 }]}>
            <Text variant="heading" style={{ fontSize: 16 }}>{isToday ? 'Upcoming medications' : `Doses on ${selected.toDateString().slice(0, 10)}`}</Text>
            {next && isToday ? <Text variant="small" color={colors.accent}>Next in {hoursUntil(next.at)}</Text> : null}
          </View>
          <View style={styles.parts}>
            {PARTS.map((p) => (
              <Pressable key={p} onPress={() => setPart(p)} style={[styles.partTab, part === p && styles.partActive]} accessibilityRole="tab" accessibilityState={{ selected: part === p }}>
                <Text variant="label" color={part === p ? colors.white : colors.textMuted}>{p}</Text>
              </Pressable>
            ))}
          </View>
          <View style={{ gap: 12, marginTop: 12 }}>
            {list.length === 0 ? (
              <Text variant="body" center style={{ paddingVertical: 16 }}>Nothing scheduled for the {part.toLowerCase()}.</Text>
            ) : (
              list.map((s) => {
                const log = findLog(doses, s.med.id, s.date, s.time);
                const future = s.date > today;
                return (
                  <Card key={`${s.med.id}-${s.time}`} style={styles.doseRow} onPress={() => router.push({ pathname: '/medications/add', params: { id: s.med.id } })} accessibilityLabel={`${s.med.name} at ${formatTime(s.time)}`}>
                    <Text variant="label" style={{ width: 70 }}>{formatTime(s.time)}</Text>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text variant="bodyStrong">{s.med.name} <Text variant="small">{s.med.dose}</Text></Text>
                      <Text variant="small">{s.med.quantity} {s.med.unit}{s.med.quantity > 1 ? 's' : ''} · {s.med.timing}</Text>
                      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                        {log ? <Badge label={log.status === 'taken' ? 'Taken' : 'Skipped'} tone={log.status === 'taken' ? 'success' : 'warning'} /> : null}
                        {needsRefill(s.med) ? <Badge label="Refill soon" tone="danger" /> : null}
                      </View>
                    </View>
                    {!log && !future ? (
                      <Pressable onPress={() => mark(s, 'taken')} accessibilityLabel={`Mark ${s.med.name} taken`} hitSlop={8}>
                        <Ionicons name="checkmark-circle-outline" size={28} color={colors.primary} />
                      </Pressable>
                    ) : null}
                  </Card>
                );
              })
            )}
          </View>
          <Button title="Add new medications" variant="outline" onPress={() => router.push('/medications/add')} style={{ marginTop: 20 }} />
        </View>
      ) : null}

      {medications.length > 0 ? (
        <Card style={[styles.refill]} onPress={() => {
          const low = medications.find(needsRefill) ?? medications[0];
          router.push({ pathname: '/refill/[medId]', params: { medId: low.id } });
        }} accessibilityLabel="Reminder to refill">
          <View style={styles.pill}>
            <Ionicons name="notifications-outline" size={20} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="label">Reminder to refill</Text>
            <Text variant="small">
              {medications.some(needsRefill)
                ? `${medications.filter(needsRefill).map((m) => m.name).join(', ')} running low. Request a refill.`
                : 'Get notified when a medication is running low.'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { width: 42, paddingVertical: 8, borderRadius: radius.md, alignItems: 'center', gap: 4 },
  dayActive: { backgroundColor: colors.primary },
  dayName: { fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  dayDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.border },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.primarySoft, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.accent },
  pill: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  parts: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.lg, padding: 4, borderWidth: 1, borderColor: colors.border },
  partTab: { flex: 1, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  partActive: { backgroundColor: colors.primary },
  doseRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  refill: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20 },
});
