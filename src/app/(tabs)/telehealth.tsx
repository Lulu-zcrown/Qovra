import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { Sheet } from '@/components/Sheet';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Text } from '@/components/Text';
import { longDate, mediumDate, timeOf } from '@/lib/dates';
import { adherence } from '@/lib/meds';
import { useStore } from '@/lib/store';
import { colors, radius } from '@/theme/tokens';

const actions = [
  { label: 'My provider', icon: 'medkit-outline', href: '/telehealth/provider' },
  { label: 'Book a visit', icon: 'calendar-outline', href: '/telehealth/book' },
  { label: 'Messages', icon: 'chatbubbles-outline', href: '/telehealth/chat' },
  { label: 'Peer support', icon: 'people-outline', href: '/telehealth/peer' },
] as const;

function Ring({ percent }: { percent: number }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <Svg width={100} height={100} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={r} stroke={colors.primarySoft} strokeWidth={9} fill="none" />
      <Circle
        cx={50}
        cy={50}
        r={r}
        stroke={colors.accent}
        strokeWidth={9}
        fill="none"
        strokeDasharray={`${(percent / 100) * c} ${c}`}
        strokeLinecap="round"
        transform="rotate(-90 50 50)"
      />
    </Svg>
  );
}

export default function Telehealth() {
  const { medications, doses, orders, appointments, profile, updateProfile } = useStore();
  const [addVl, setAddVl] = useState(false);
  const [vl, setVl] = useState('');
  const month = adherence(medications, doses, 30);
  const week = adherence(medications, doses, 7);
  const loads = [...(profile?.viralLoads ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const latest = loads[0];
  const undetectable = latest ? latest.value < 50 : false;
  const nextAppt = appointments
    .filter((a) => a.status === 'booked' && new Date(a.at) > new Date())
    .sort((a, b) => a.at.localeCompare(b.at))[0];
  const lastRefill = orders
    .filter((o) => o.status === 'delivered' || o.status === 'picked_up')
    .map((o) => new Date(o.deliveredAt ?? o.createdAt).getTime())
    .sort((a, b) => b - a)[0];
  const daysSinceRefill = lastRefill ? Math.floor((Date.now() - lastRefill) / 86_400_000) : null;

  const status =
    month.total === 0 ? 'Getting started' : month.percent >= 95 ? 'Excellent' : month.percent >= 80 ? 'On track' : 'Needs attention';
  const encouragement =
    month.total === 0
      ? 'Add your medicines to start tracking your progress.'
      : month.percent >= 80
        ? 'You’re keeping up with your treatment. Keep it going!'
        : 'Every dose counts. Your reminders can help you get back on track.';

  return (
    <Screen bottomInset={TAB_BAR_SPACE}>
      <Text variant="title" style={{ fontSize: 26 }}>Your health journey</Text>
      <Text variant="body" style={{ marginTop: 4, marginBottom: 20 }}>Your treatment, results and care in one place.</Text>

      <View style={styles.actions}>
        {actions.map((a) => (
          <Pressable key={a.label} onPress={() => router.push(a.href)} style={styles.action} accessibilityRole="button" accessibilityLabel={a.label}>
            <View style={styles.actionIcon}>
              <Ionicons name={a.icon} size={22} color={colors.primary} />
            </View>
            <Text variant="smallStrong" center>{a.label}</Text>
          </Pressable>
        ))}
      </View>

      {nextAppt ? (
        <Card style={[styles.row, { marginBottom: 16, borderColor: colors.accent }]} onPress={() => router.push('/telehealth/appointments')} accessibilityLabel="Next appointment">
          <Ionicons name="videocam-outline" size={22} color={colors.accent} />
          <View style={{ flex: 1 }}>
            <Text variant="label">Next consultation · {nextAppt.doctorName}</Text>
            <Text variant="small">{longDate(new Date(nextAppt.at))} · {timeOf(new Date(nextAppt.at))}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
        </Card>
      ) : null}

      <Card style={{ gap: 16 }}>
        <View style={styles.row}>
          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            <Ring percent={month.percent} />
            <View style={StyleSheet.absoluteFill}>
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Text variant="heading">{month.total ? `${month.percent}%` : '—'}</Text>
                <Text style={{ fontSize: 10 }} color={colors.textMuted}>30 days</Text>
              </View>
            </View>
          </View>
          <View style={{ flex: 1, marginLeft: 16 }}>
            <Text variant="small">Overall health progress</Text>
            <Text variant="title" color={colors.primary}>{status}</Text>
          </View>
        </View>
        <Text variant="body">{encouragement}</Text>
      </Card>

      <View style={[styles.between, { marginTop: 24, marginBottom: 12 }]}>
        <Text variant="heading" style={{ fontSize: 16 }}>Viral load</Text>
        <Pressable onPress={() => setAddVl(true)} accessibilityRole="button" hitSlop={8} style={styles.row}>
          <Text variant="label" color={colors.accent}>Add result</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.accent} />
        </Pressable>
      </View>
      <Card style={{ gap: 14 }}>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text variant="small">Current result</Text>
            <Text variant="title">{latest ? latest.value.toLocaleString() : '—'}</Text>
            <Text variant="small">copies/mL</Text>
          </View>
          <View style={styles.divider} />
          <View style={{ flex: 1, paddingLeft: 16 }}>
            <Text variant="small">Target</Text>
            <Text variant="title" color={colors.success}>{'< 50'}</Text>
            <Text variant="small">Undetectable</Text>
          </View>
        </View>
        <View style={styles.info}>
          <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
          <Text variant="small" color={colors.text} style={{ flex: 1 }}>
            {latest
              ? undetectable
                ? 'Your last result was undetectable. Undetectable means untransmittable (U=U).'
                : 'Talk to your provider about this result. Taking every dose helps bring it down.'
              : 'Add your viral load results from the clinic to follow your progress over time.'}
          </Text>
        </View>
        {latest ? (
          <View style={styles.between}>
            <Text variant="small">Last tested</Text>
            <Text variant="smallStrong">{mediumDate(new Date(latest.date))}</Text>
          </View>
        ) : null}
      </Card>

      <Text variant="heading" style={{ fontSize: 16, marginTop: 24, marginBottom: 12 }}>Care at a glance</Text>
      <View style={styles.metrics}>
        <Metric icon="medkit-outline" label="Adherence this week" value={week.total ? `${week.percent}%` : '—'} />
        <Metric icon="checkmark-done-outline" label="Doses taken this week" value={String(week.taken)} />
        <Metric icon="refresh-outline" label="Days since last refill" value={daysSinceRefill === null ? '—' : String(daysSinceRefill)} />
        <Metric icon="calendar-outline" label="Upcoming visits" value={String(appointments.filter((a) => a.status === 'booked' && new Date(a.at) > new Date()).length)} />
      </View>

      <Card style={[styles.row, { marginTop: 16 }]} onPress={() => router.push('/medications/add-reminder')} accessibilityLabel="Reminder settings">
        <View style={styles.bell}>
          <Ionicons name="notifications-outline" size={20} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="label">Reminder settings</Text>
          <Text variant="small">Choose when Qovra reminds you.</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
      </Card>

      <View style={[styles.row, { marginTop: 20, alignItems: 'flex-start' }]}>
        <Text style={{ fontSize: 24 }}>🌱</Text>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text variant="heading" style={{ fontSize: 16 }}>One day at a time</Text>
          <Text variant="small">Small steps every day add up to a healthier you. We’re here with you.</Text>
        </View>
      </View>

      <Sheet visible={addVl} onClose={() => setAddVl(false)}>
        <Text variant="title" style={{ marginBottom: 8 }}>Add a viral load result</Text>
        <Text variant="body" style={{ marginBottom: 16 }}>Enter the number from your latest lab report.</Text>
        <Field label="Copies per mL" keyboardType="number-pad" placeholder="e.g. 40" value={vl} onChangeText={setVl} />
        <Button
          title="Save result"
          style={{ marginTop: 20 }}
          disabled={!(Number(vl) >= 0) || vl === ''}
          onPress={async () => {
            await updateProfile({ viralLoads: [...(profile?.viralLoads ?? []), { value: Number(vl), date: new Date().toISOString() }] });
            setVl('');
            setAddVl(false);
          }}
        />
      </Sheet>
    </Screen>
  );
}

function Metric({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  return (
    <Card style={styles.metric}>
      <Ionicons name={icon} size={20} color={colors.accent} />
      <Text variant="title">{value}</Text>
      <Text variant="small">{label}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  action: { width: '23%', alignItems: 'center', gap: 6 },
  actionIcon: { width: 56, height: 56, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  divider: { width: 1, height: 64, backgroundColor: colors.border },
  info: { flexDirection: 'row', gap: 8, backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: 12 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  metric: { width: '47.5%', gap: 6 },
  bell: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
