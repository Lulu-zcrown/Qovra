import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { mediumDate } from '@/lib/dates';
import { adherence } from '@/lib/meds';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/theme/tokens';

const ink = '#16363D';
const grey = '#61777D';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The dotted progress ring from the design: 24 dots, the completed share in teal. */
function DotRing({ percent }: { percent: number }) {
  const n = 24;
  const on = Math.round((percent / 100) * n);
  return (
    <Svg width={100} height={100} viewBox="0 0 100 100">
      {Array.from({ length: n }).map((_, i) => {
        const a = ((i / n) * 360 - 90) * (Math.PI / 180);
        return <Circle key={i} cx={50 + 44 * Math.cos(a)} cy={50 + 44 * Math.sin(a)} r={3.2} fill={i < on ? colors.accent : '#DDE7E8'} />;
      })}
    </Svg>
  );
}

// Matches the "TELEHEALTH DASHBOARD" frame (Overview / Your health journey).
export default function Telehealth() {
  const { medications, doses, orders, appointments, profile, updateProfile } = useStore();
  const insets = useSafeAreaInsets();
  const [history, setHistory] = useState(false);
  const [vl, setVl] = useState('');
  const month = adherence(medications, doses, 30);
  const missed = month.total - month.taken;
  const loads = [...(profile?.viralLoads ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const latest = loads[0];
  const target = 20;
  const lastRefill = orders
    .filter((o) => o.status === 'delivered' || o.status === 'picked_up')
    .map((o) => new Date(o.deliveredAt ?? o.createdAt).getTime())
    .sort((a, b) => b - a)[0];
  const daysSinceRefill = lastRefill ? Math.floor((Date.now() - lastRefill) / 86_400_000) : null;
  const quarterStart = new Date(new Date().getFullYear(), Math.floor(new Date().getMonth() / 3) * 3, 1);
  const quarterAppts = appointments.filter((a) => a.status !== 'cancelled' && new Date(a.at) >= quarterStart).length;

  const status = month.total === 0 ? 'Getting started' : month.percent >= 70 ? 'On track' : 'Needs attention';
  const range = loads.length ? `${MONTHS[new Date(loads[loads.length - 1].date).getMonth()]} – ${MONTHS[new Date(loads[0].date).getMonth()]}` : '—';

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Screen bottomInset={110}>
        <View style={styles.top}>
          <Pressable onPress={() => router.navigate('/home')} style={styles.back} accessibilityRole="button" accessibilityLabel="Back">
            <Ionicons name="chevron-back" size={16} color={ink} />
          </Pressable>
          <Text style={styles.overview}>Overview</Text>
        </View>

        <Text style={styles.title}>Your health{'\n'}journey</Text>
        <Text style={styles.sub}>Your progress, one step at a time.</Text>

        <View style={[styles.card, { paddingTop: 20, paddingBottom: 20 }]}>
          <View style={styles.row}>
            <View style={{ width: 100, height: 100, marginLeft: -4 }}>
              <DotRing percent={month.percent} />
              <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
                <Text style={styles.pct}>{month.total ? `${month.percent}%` : '—'}</Text>
                <Text style={styles.complete}>complete</Text>
              </View>
            </View>
            <View style={{ flex: 1, marginLeft: 16 }}>
              <Text style={styles.small}>Overall health progress</Text>
              <Text style={styles.status}>{status}</Text>
            </View>
          </View>
          <Text style={[styles.body, { marginTop: 16 }]}>
            {month.total === 0
              ? 'Add your medicines to start tracking your progress. Every step matters.'
              : 'Keep taking your medication and attending your appointments. Every step matters.'}
          </Text>
        </View>

        <View style={[styles.between, { marginTop: 28, marginBottom: 14 }]}>
          <Text style={styles.section}>Viral load</Text>
          <Pressable onPress={() => setHistory(true)} accessibilityRole="button" hitSlop={8} style={styles.row}>
            <Text style={styles.link}>View history </Text>
            <Ionicons name="chevron-forward" size={14} color={colors.accent} />
          </Pressable>
        </View>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Latest result</Text>
              <Text style={styles.big}>{latest ? (latest.value < 70 ? '<70' : latest.value.toLocaleString()) : '—'}</Text>
            </View>
            <View style={styles.divider} />
            <View style={{ flex: 1, paddingLeft: 20 }}>
              <Text style={[styles.label, { marginTop: 8 }]}>Your target</Text>
              <Text style={[styles.big, { fontSize: 32 }]}>{`<${target}`}</Text>
            </View>
          </View>
          <View style={styles.info}>
            <Ionicons name="information-circle-outline" size={18} color={ink} />
            <Text style={[styles.infoText, { flex: 1 }]}>
              {latest
                ? latest.value < target
                  ? `Your latest result is below ${target}. You have reached your target.`
                  : latest.value < 70
                    ? `Your latest result is reported as below 70. This does not confirm the below-${target} target.`
                    : 'Talk to your provider about this result. Taking every dose helps bring it down.'
                : 'Add your viral load results from the clinic to follow your progress over time.'}
            </Text>
          </View>
          <View style={[styles.between, { marginTop: 16 }]}>
            <Text style={styles.foot}>Your journey so far</Text>
            <Text style={styles.foot}>{range}</Text>
          </View>
        </View>

        <Text style={[styles.section, { marginTop: 28, marginBottom: 14 }]}>Your care at a glance</Text>
        <View style={styles.metrics}>
          <Metric
            value={month.total ? `${month.percent}%` : '—'}
            label={'Medication\nadherence'}
            note="Doses taken as planned"
            icon={<MaterialCommunityIcons name="pill" size={20} color={colors.accent} />}
            onPress={() => router.push('/medications')}
          />
          <Metric
            value={String(missed)}
            label="Missed doses"
            note="In the last 30 days"
            icon={<Ionicons name="checkmark-circle-outline" size={20} color={colors.accent} />}
            onPress={() => router.push('/medications')}
          />
          <Metric
            value={daysSinceRefill === null ? '—' : String(daysSinceRefill)}
            label="Days since last refill"
            note="Medication supply"
            icon={<Ionicons name="cube-outline" size={19} color={colors.accent} />}
            onPress={() => router.navigate('/delivery')}
          />
          <Metric
            value={String(quarterAppts)}
            label="Appointments"
            note="This quarter"
            icon={<Ionicons name="calendar-outline" size={19} color={colors.accent} />}
            onPress={() => router.push('/telehealth/appointments')}
          />
        </View>

        <Pressable
          style={[styles.card, styles.row, { marginTop: 16, paddingVertical: 16 }]}
          onPress={() => router.push('/medications/add-reminder')}
          accessibilityRole="button"
          accessibilityLabel="Set daily reminder"
        >
          <View style={styles.bell}>
            <Ionicons name="notifications-outline" size={18} color="#B42318" />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={[styles.section, { fontSize: 13 }]}>Set daily reminder</Text>
            <Text style={[styles.foot, { marginTop: 4 }]}>Daily & monthly limit alerts</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.accent} />
        </Pressable>

        <View style={[styles.row, { marginTop: 28, alignItems: 'flex-start', paddingHorizontal: 6 }]}>
          <MaterialCommunityIcons name="sprout-outline" size={22} color={colors.primary} />
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={[styles.section, { fontSize: 17 }]}>Small steps. Big progress.</Text>
            <Text style={[styles.foot, { marginTop: 6, lineHeight: 17 }]}>You’re not just managing your health. You’re building a healthier future.</Text>
          </View>
        </View>
      </Screen>

      {/* The dashboard's own bottom bar from the design: Journey, medications, appointments, care team. */}
      <View style={[styles.nav, { bottom: Math.max(insets.bottom, 12) + 2 }]} accessibilityRole="tablist">
        <View style={styles.navActive} accessibilityRole="tab" accessibilityState={{ selected: true }} accessibilityLabel="Journey">
          <Ionicons name="stats-chart-outline" size={16} color={colors.white} />
          <Text style={styles.navLabel}>Journey</Text>
        </View>
        <Pressable style={styles.navItem} onPress={() => router.push('/medications')} accessibilityRole="tab" accessibilityLabel="Medications">
          <View>
            <MaterialCommunityIcons name="pill" size={22} color="#7C8B8F" />
          </View>
        </Pressable>
        <Pressable style={styles.navItem} onPress={() => router.push('/telehealth/appointments')} accessibilityRole="tab" accessibilityLabel="Appointments">
          <Ionicons name="calendar-outline" size={21} color="#7C8B8F" />
        </Pressable>
        <Pressable style={styles.navItem} onPress={() => router.push('/telehealth/provider')} accessibilityRole="tab" accessibilityLabel="My care team">
          <Ionicons name="person-outline" size={21} color="#7C8B8F" />
        </Pressable>
      </View>

      <Sheet visible={history} onClose={() => setHistory(false)}>
        <Text variant="title" style={{ marginBottom: 8 }}>
          Viral load history
        </Text>
        {loads.length ? (
          loads.map((l) => (
            <View key={l.date} style={[styles.between, { paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.border }]}>
              <Text variant="bodyStrong">{l.value.toLocaleString()} copies/mL</Text>
              <Text variant="small">{mediumDate(new Date(l.date))}</Text>
            </View>
          ))
        ) : (
          <Text variant="body">No results yet.</Text>
        )}
        <Text variant="label" style={{ marginTop: 20 }}>
          Add a new result
        </Text>
        <Field label="Copies per mL" keyboardType="number-pad" placeholder="e.g. 40" value={vl} onChangeText={setVl} />
        <Button
          title="Save result"
          style={{ marginTop: 20 }}
          disabled={!(Number(vl) >= 0) || vl === ''}
          onPress={async () => {
            await updateProfile({ viralLoads: [...(profile?.viralLoads ?? []), { value: Number(vl), date: new Date().toISOString() }] });
            setVl('');
            setHistory(false);
          }}
        />
      </Sheet>
    </View>
  );
}

function Metric({ value, label, note, icon, onPress }: { value: string; label: string; note: string; icon: React.ReactNode; onPress: () => void }) {
  return (
    <Pressable style={styles.metric} onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label.replace('\n', ' ')}: ${value}`}>
      <View style={styles.between}>
        <Text style={styles.metricValue}>{value}</Text>
        {icon}
      </View>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.foot}>{note}</Text>
    </Pressable>
  );
}

const card = {
  backgroundColor: colors.white,
  borderRadius: 18,
  borderWidth: 1,
  borderColor: '#E3EBEC',
} as const;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', marginTop: 24 },
  back: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: '#DDE7E8', alignItems: 'center', justifyContent: 'center' },
  overview: { fontFamily: fonts.regular, fontSize: 14, color: grey, marginLeft: 76 },
  title: { fontFamily: fonts.semibold, fontSize: 24, lineHeight: 34, color: ink, marginTop: 18 },
  sub: { fontFamily: fonts.regular, fontSize: 12, color: grey, marginTop: 4, marginBottom: 6 },
  card: { ...card, paddingHorizontal: 20, paddingVertical: 20 },
  pct: { fontFamily: fonts.medium, fontSize: 22, color: ink },
  complete: { fontFamily: fonts.regular, fontSize: 11, color: ink },
  small: { fontFamily: fonts.regular, fontSize: 12, color: grey },
  status: { fontFamily: fonts.semibold, fontSize: 22, color: colors.primary, marginTop: 6 },
  body: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: grey },
  section: { fontFamily: fonts.semibold, fontSize: 17, color: ink },
  link: { fontFamily: fonts.regular, fontSize: 13, color: grey },
  label: { fontFamily: fonts.regular, fontSize: 13, color: grey },
  big: { fontFamily: fonts.semibold, fontSize: 40, color: ink, marginTop: 6 },
  divider: { width: 1, height: 64, backgroundColor: colors.accent },
  info: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#E8F4F5',
    borderWidth: 1,
    borderColor: '#D2E6E8',
    borderRadius: 12,
    padding: 12,
    marginTop: 24,
    alignItems: 'flex-start',
  },
  infoText: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 17, color: grey },
  foot: { fontFamily: fonts.regular, fontSize: 11, color: grey },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  metric: { ...card, width: '48.3%', paddingHorizontal: 14, paddingTop: 18, paddingBottom: 16, gap: 6 },
  metricValue: { fontFamily: fonts.semibold, fontSize: 26, color: ink },
  metricLabel: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: grey, marginTop: 4 },
  bell: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#FCE4E4', alignItems: 'center', justifyContent: 'center' },
  nav: {
    position: 'absolute',
    left: 24,
    right: 24,
    height: 76,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#E3EBEC',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    shadowColor: ink,
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  navActive: {
    width: 96,
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  navLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.white },
  navItem: { flex: 1, height: 52, alignItems: 'center', justifyContent: 'center' },
});
