import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { FloatingNav } from '@/components/TabBar';
import { Text } from '@/components/Text';
import { dayKey, formatTime, monthTitle, shortDay, weekOf } from '@/lib/dates';
import { dosesForDay, findLog, monthProgress, needsRefill, ScheduledDose } from '@/lib/meds';
import { uuid } from '@/lib/secure';
import { useStore } from '@/lib/store';
import type { DoseStatus } from '@/lib/types';
import { colors, fonts } from '@/theme/tokens';

// Matches the "Medications" frame: month title with a bell, a monthly progress card and a timeline of doses.
export default function Medications() {
  const { medications, doses, orders, appointments, upsert, remove } = useStore();
  const [selected, setSelected] = useState(new Date());
  const today = dayKey(new Date());
  const week = weekOf(selected);
  const progress = monthProgress(medications, doses, selected);
  const scheduled = useMemo(() => dosesForDay(medications, selected), [medications, selected]);
  const unread =
    medications.filter(needsRefill).length +
    orders.filter((o) => ['approved', 'in_transit', 'arrived', 'ready'].includes(o.status)).length +
    appointments.filter((a) => a.status === 'booked' && new Date(a.at) > new Date()).length;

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

  // The design shows four timeline stops even when the day has fewer doses.
  const stops = Math.max(4, scheduled.length + 1);

  return (
    <View style={{ flex: 1, backgroundColor: colors.white }}>
      <Screen background={colors.white} padded={false} bottomInset={90}>
        <View style={styles.top}>
          <Text style={styles.month}>{monthTitle(selected)}</Text>
          <Pressable onPress={() => router.push('/notifications')} style={styles.bell} accessibilityLabel="Notifications">
            <Ionicons name="notifications-outline" size={22} color={colors.slate} />
            {unread ? <View style={styles.bellDot} /> : null}
          </Pressable>
        </View>
        {unread ? (
          <View style={styles.tipWrap} pointerEvents="none">
            <View style={styles.tipArrow} />
            <View style={styles.tip}>
              <Text style={styles.tipText}>
                {unread} New Notification{unread > 1 ? 's' : ''}
              </Text>
            </View>
          </View>
        ) : null}

        <View style={styles.progressCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Monthly progress</Text>
            <Pressable onPress={() => router.push('/medications/add-reminder')} style={styles.chev} accessibilityLabel="Reminders">
              <Ionicons name="chevron-forward" size={18} color={colors.slate} />
            </Pressable>
          </View>
          <View style={styles.week}>
            {week.map((d) => {
              const k = dayKey(d);
              const active = k === dayKey(selected);
              return (
                <Pressable
                  key={k}
                  onPress={() => setSelected(d)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={d.toDateString()}
                  style={[styles.day, active && styles.dayActive]}
                >
                  <Text style={[styles.dayName, active && { color: colors.accent }]}>{shortDay(d)}</Text>
                  <Text style={[styles.dayNum, active && { color: colors.accent }]}>{d.getDate()}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${(progress.completed / Math.max(1, progress.total)) * 100}%` }]} />
          </View>
          <Text style={styles.count}>
            {progress.completed} of {progress.total} completed
          </Text>
        </View>

        <View style={styles.timeline}>
          <View style={styles.line} />
          {Array.from({ length: stops }).map((_, i) => {
            const s = scheduled[i];
            const log = s ? findLog(doses, s.med.id, s.date, s.time) : undefined;
            const future = s ? s.date > today : false;
            return (
              <View key={i} style={styles.stop}>
                <View style={styles.node} />
                {s ? (
                  <View style={styles.dose}>
                    <Text style={styles.time}>{formatTime(s.time).replace(' ', '')}</Text>
                    <View style={styles.doseRow}>
                      <View style={styles.pill}>
                        <View>
                          <MaterialCommunityIcons name="pill" size={24} color="#475569" />
                        </View>
                      </View>
                      <View style={{ flex: 1, gap: 4 }}>
                        <Pressable
                          onPress={() => router.push({ pathname: '/medications/add', params: { id: s.med.id } })}
                          accessibilityRole="button"
                          accessibilityLabel={`Edit ${s.med.name}, ${formatTime(s.time)}`}
                          style={{ gap: 4 }}
                        >
                          <Text style={styles.name}>{s.med.name}</Text>
                          <Text style={styles.meta}>
                            • {s.med.dose}
                            {'   '}• {s.med.quantity} {cap(s.med.unit)}
                            {s.med.quantity > 1 ? 's' : ''}
                            {'   '}• {s.med.timing}
                          </Text>
                        </Pressable>
                        {log ? (
                          <Pressable onPress={() => undo(s)} style={styles.status} accessibilityLabel={`${log.status}. Tap to undo`}>
                            <Ionicons
                              name={log.status === 'taken' ? 'checkmark-circle' : 'close-circle'}
                              size={18}
                              color={log.status === 'taken' ? '#16A34A' : '#EF4444'}
                            />
                            <Text style={[styles.statusText, { color: log.status === 'taken' ? '#16A34A' : '#EF4444' }]}>
                              {log.status === 'taken' ? 'Taken' : 'Skipped'}
                            </Text>
                          </Pressable>
                        ) : !future ? (
                          <View style={[styles.status, { gap: 16 }]}>
                            <Pressable onPress={() => mark(s, 'taken')} accessibilityLabel={`Mark ${s.med.name} taken`} style={styles.status}>
                              <Ionicons name="checkmark-circle-outline" size={18} color="#16A34A" />
                              <Text style={[styles.statusText, { color: '#16A34A' }]}>Taken</Text>
                            </Pressable>
                            <Pressable onPress={() => mark(s, 'skipped')} accessibilityLabel={`Skip ${s.med.name}`} style={styles.status}>
                              <Ionicons name="close-circle-outline" size={18} color="#EF4444" />
                              <Text style={[styles.statusText, { color: '#EF4444' }]}>Skip</Text>
                            </Pressable>
                          </View>
                        ) : (
                          <Text style={[styles.meta, { marginTop: 4 }]}>Upcoming</Text>
                        )}
                        {needsRefill(s.med) ? (
                          <Pressable
                            onPress={() => router.push({ pathname: '/refill/[medId]', params: { medId: s.med.id } })}
                            accessibilityLabel="Request a refill"
                          >
                            <Text style={styles.refill}>(Refill needed soon!)</Text>
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        {medications.length === 0 ? (
          <Text variant="body" center style={{ marginHorizontal: 24, marginTop: -150 }}>
            No medications yet. Add your medicine and Qovra will remind you when it’s time.
          </Text>
        ) : null}
        <Button title="Add new medications" variant="outline" onPress={() => router.push('/medications/add')} style={{ marginHorizontal: 24, marginTop: 8 }} />
      </Screen>
      <FloatingNav active="home" />
    </View>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 24, paddingRight: 23, marginTop: 30 },
  month: { fontFamily: fonts.medium, fontSize: 17, color: colors.slate },
  bell: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  bellDot: { position: 'absolute', top: 11, right: 13, width: 6, height: 6, borderRadius: 3, backgroundColor: '#EF4444' },
  tipWrap: { position: 'absolute', right: 6, top: 104, alignItems: 'flex-end', zIndex: 2 },
  tipArrow: { width: 10, height: 10, backgroundColor: colors.accent, transform: [{ rotate: '45deg' }], marginRight: 46, marginBottom: -5 },
  tip: { backgroundColor: colors.accent, borderRadius: 10, paddingHorizontal: 12, height: 24, justifyContent: 'center' },
  tipText: { fontFamily: fonts.medium, fontSize: 10, color: colors.white },
  progressCard: {
    marginHorizontal: 16,
    marginTop: 30,
    backgroundColor: colors.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 17, color: colors.slate },
  chev: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  day: {
    width: 40,
    height: 56,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  dayActive: { borderColor: colors.accent, backgroundColor: '#ECFEFF' },
  dayName: { fontFamily: fonts.medium, fontSize: 11, color: '#64748B' },
  dayNum: { fontFamily: fonts.semibold, fontSize: 16, color: colors.slate },
  track: { height: 8, borderRadius: 4, backgroundColor: '#E2E8F0', overflow: 'hidden', marginTop: 14 },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.accent },
  count: { fontFamily: fonts.regular, fontSize: 12, color: '#64748B', marginTop: 10 },
  timeline: { marginTop: 28, paddingLeft: 24 },
  line: { position: 'absolute', left: 28, top: 4, bottom: 0, width: 1, backgroundColor: '#CBD5E1' },
  stop: { minHeight: 135, flexDirection: 'row' },
  node: { width: 9, height: 9, borderRadius: 5, borderWidth: 1, borderColor: '#CBD5E1', backgroundColor: colors.white, marginTop: 0 },
  dose: {
    flex: 1,
    marginLeft: 33,
    marginRight: 24,
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    paddingTop: 10,
    paddingBottom: 12,
    paddingHorizontal: 22,
    alignSelf: 'flex-start',
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  time: { alignSelf: 'flex-end', fontFamily: fonts.medium, fontSize: 10, color: colors.slate },
  doseRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 4 },
  pill: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontFamily: fonts.regular, fontSize: 10, color: colors.slate },
  meta: { fontFamily: fonts.regular, fontSize: 10, color: '#94A3B8' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  statusText: { fontFamily: fonts.regular, fontSize: 10 },
  refill: { fontFamily: fonts.medium, fontSize: 10, color: colors.accent, marginTop: 2 },
});
