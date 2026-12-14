import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, View } from 'react-native';

import { Avatar } from '@/components/AvatarGrid';
import { Screen } from '@/components/Screen';
import { InfoSheet, Sheet } from '@/components/Sheet';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { adherence, applyReminderPreference } from '@/lib/meds';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/theme/tokens';

const bg = '#FBF6F9';

function Row({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.row}>
      <Text style={styles.rowText}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color="#111" />
    </Pressable>
  );
}

type SheetKey = null | 'medical' | 'subscription' | 'notifications' | 'language' | 'security' | 'support' | 'legal' | 'logout';

export default function Account() {
  const store = useStore();
  const { profile, updateProfile, signOut, backend, medications, doses, orders, appointments } = store;
  const [open, setOpen] = useState<SheetKey>(null);
  const close = () => setOpen(null);
  if (!profile) return null;

  const stats = adherence(medications, doses, 30);
  const lastRefill = orders
    .filter((o) => o.status === 'delivered' || o.status === 'picked_up')
    .map((o) => new Date(o.deliveredAt ?? o.createdAt).getTime())
    .sort((a, b) => b - a)[0];
  const daysSinceRefill = lastRefill ? Math.floor((Date.now() - lastRefill) / 86_400_000) : null;
  const quarterStart = new Date();
  quarterStart.setMonth(Math.floor(quarterStart.getMonth() / 3) * 3, 1);
  const apptsThisQuarter = appointments.filter((a) => a.status === 'booked' && new Date(a.at) >= quarterStart).length;
  const prefs = profile.notificationPrefs;

  return (
    <Screen bottomInset={TAB_BAR_SPACE} background={bg}>
      <Pressable onPress={() => router.push('/home')} accessibilityRole="link" style={{ marginTop: 8, alignSelf: 'flex-start' }}>
        <Text style={styles.home}>‹ Home</Text>
      </Pressable>
      <Text style={styles.title}>Profile</Text>

      <View style={styles.profile}>
        <View style={{ flex: 1 }}>
          <Avatar index={Math.max(0, profile.avatar)} size={40} />
          <Text style={styles.name}>{profile.anonymous ? profile.alias : profile.name.split(' ')[0]}</Text>
          <Text style={styles.email}>{profile.anonymous ? 'Anonymous account' : (profile.email ?? profile.phone ?? '')}</Text>
        </View>
        <Pressable
          onPress={() => router.push('/profile/edit')}
          accessibilityRole="button"
          accessibilityLabel="Edit profile"
          hitSlop={10}
          style={{ marginTop: 18 }}
        >
          <MaterialCommunityIcons name="square-edit-outline" size={24} color="#111" />
        </Pressable>
      </View>

      <View style={styles.group}>
        <Row label="Medical Information" onPress={() => setOpen('medical')} />
        <Row label="Subscription & payment" onPress={() => setOpen('subscription')} />
        <Row label="Notification Preferences" onPress={() => setOpen('notifications')} />
      </View>
      <View style={styles.group}>
        <Row label="Language Preference" onPress={() => setOpen('language')} />
        <Row label="Privacy & Security" onPress={() => setOpen('security')} />
        <Row label="Support & Feedback" onPress={() => setOpen('support')} />
      </View>
      <Pressable onPress={() => setOpen('legal')} accessibilityRole="button" style={styles.legal}>
        <Text style={styles.rowText}>Legal & Terms</Text>
      </Pressable>
      {!backend && medications.length === 0 ? (
        <Button
          title="Add sample data for a demo"
          variant="soft"
          onPress={async () => {
            await store.loadSampleData();
            Alert.alert('Sample data added', 'Medications, orders, an appointment and messages from the design are now in the app.');
          }}
          style={{ marginTop: 16 }}
        />
      ) : null}
      <Pressable onPress={() => setOpen('logout')} accessibilityRole="button" accessibilityLabel="Log out" style={styles.logout}>
        <Text style={styles.logoutText}>LOG OUT</Text>
        <Ionicons name="power" size={24} color="#B5454F" />
      </Pressable>

      <InfoSheet
        visible={open === 'medical'}
        onClose={close}
        title="Your care at a glance"
        body={
          <View style={{ gap: 6 }}>
            <Text variant="bodyStrong">Medication adherence: {stats.total ? `${stats.percent}%` : 'No doses logged yet'}</Text>
            <Text variant="bodyStrong">Days since last refill: {daysSinceRefill ?? 'No refills yet'}</Text>
            <Text variant="bodyStrong">Appointments this quarter: {apptsThisQuarter}</Text>
          </View>
        }
        actionLabel="Open health overview"
        onAction={() => {
          close();
          router.push('/telehealth');
        }}
      />
      <InfoSheet
        visible={open === 'subscription'}
        onClose={close}
        title="Subscription & payment"
        body="Qovra is free while we’re in early access. No payment details are needed."
      />
      <Sheet visible={open === 'notifications'} onClose={close}>
        <Text variant="title" style={{ marginBottom: 16 }}>
          Notification preferences
        </Text>
        {(
          [
            ['medication', 'Daily medication reminder'],
            ['refill', 'Refill alerts'],
            ['appointment', 'Appointment reminders'],
          ] as const
        ).map(([key, label]) => (
          <View key={key} style={styles.switchRow}>
            <Text variant="bodyStrong" style={{ flex: 1 }}>
              {label}
            </Text>
            <Switch
              value={prefs[key]}
              onValueChange={(v) => {
                updateProfile({ notificationPrefs: { ...prefs, [key]: v } });
                if (key === 'medication') applyReminderPreference(medications, v).catch(() => {});
              }}
              trackColor={{ true: colors.accent, false: colors.border }}
              accessibilityLabel={label}
            />
          </View>
        ))}
        <Text variant="small" style={{ marginTop: 12 }}>
          Reminders never show medicine names on your lock screen.
        </Text>
        <Button
          title="Manage reminders"
          style={{ marginTop: 20 }}
          onPress={() => {
            close();
            router.push('/medications/add-reminder');
          }}
        />
      </Sheet>
      <InfoSheet
        visible={open === 'language'}
        onClose={close}
        title="Language preference"
        body="Qovra is available in English. Yoruba, Hausa and Igbo are on the way."
        actionLabel="Use English"
      />
      <InfoSheet
        visible={open === 'security'}
        onClose={close}
        title="Privacy & security"
        body={`Your app is protected with your PIN and locks itself after a minute in the background. Community spaces only show your ID (${profile.alias}). Optional data sharing is ${profile.answers.dataSharing?.startsWith('Yes') ? 'on' : 'off'}.`}
        actionLabel="Change my PIN"
        onAction={() => {
          close();
          router.push('/onboarding/pin');
        }}
        secondaryLabel="Done"
      />
      <InfoSheet
        visible={open === 'support'}
        onClose={close}
        title="Support & feedback"
        body="For a medication or care question, contact your care team through confidential messaging."
        actionLabel="Message your care team"
        onAction={() => {
          close();
          router.push('/telehealth/chat');
        }}
      />
      <InfoSheet
        visible={open === 'legal'}
        onClose={close}
        title="Privacy comes first"
        body="Qovra is a support tool and doesn’t replace advice from your doctor. Your health information is encrypted, only visible to you, and never shared without your consent. In an emergency, contact your nearest health facility."
        actionLabel="Close"
      />
      <InfoSheet
        visible={open === 'logout'}
        onClose={close}
        title="Log out?"
        body={
          profile.anonymous && !profile.email
            ? 'This is an anonymous account. If you log out, you won’t be able to get back into it, and its data will be gone from this phone.'
            : 'Your reminders will stop on this phone until you sign in again.'
        }
        actionLabel="Log out"
        destructive
        onAction={async () => {
          close();
          await signOut();
          router.replace('/welcome');
        }}
        secondaryLabel="Stay signed in"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  home: { fontFamily: fonts.semibold, fontSize: 12, color: colors.primary },
  title: { fontFamily: fonts.medium, fontSize: 14, color: '#111', marginBottom: 12 },
  profile: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: '#EDE4EA',
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 34,
    marginBottom: 36,
  },
  name: { fontFamily: fonts.medium, fontSize: 16, color: '#111', marginTop: 8 },
  email: { fontFamily: fonts.regular, fontSize: 10, color: '#111', marginTop: 8 },
  group: { borderWidth: 1, borderColor: '#E7DEE4', borderRadius: 10, paddingVertical: 4, marginBottom: 36 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, height: 58 },
  rowText: { fontFamily: fonts.medium, fontSize: 13, color: '#111' },
  legal: { paddingHorizontal: 22, height: 40, justifyContent: 'center' },
  logout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 22, paddingRight: 16, height: 56, marginTop: 20 },
  logoutText: { fontFamily: fonts.semibold, fontSize: 16, color: '#B5454F' },
  switchRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
});
