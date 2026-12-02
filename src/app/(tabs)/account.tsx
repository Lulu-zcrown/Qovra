import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Switch, View } from 'react-native';

import { Avatar } from '@/components/AvatarGrid';
import { Card, ListRow } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { InfoSheet, Sheet } from '@/components/Sheet';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { adherence, applyReminderPreference } from '@/lib/meds';
import { useStore } from '@/lib/store';
import { colors } from '@/theme/tokens';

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
    <Screen bottomInset={TAB_BAR_SPACE}>
      <Pressable onPress={() => router.push('/home')} accessibilityRole="link">
        <Text variant="small" color={colors.textMuted}>‹ Home</Text>
      </Pressable>
      <Text variant="heading" style={{ marginTop: 8, marginBottom: 16 }}>Profile</Text>

      <Card style={styles.profile} onPress={() => router.push('/profile/edit')} accessibilityLabel="Edit profile">
        <Avatar index={Math.max(0, profile.avatar)} size={64} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="heading">{profile.anonymous ? profile.alias : profile.name}</Text>
          <Text variant="small">{profile.anonymous ? 'Anonymous account' : profile.email ?? profile.phone ?? ''}</Text>
          <Text variant="smallStrong" color={colors.accent} style={{ marginTop: 4 }}>Edit profile</Text>
        </View>
      </Card>

      <Card style={styles.group}>
        <ListRow icon="medkit-outline" label="Medical Information" onPress={() => setOpen('medical')} />
        <ListRow icon="card-outline" label="Subscription & payment" onPress={() => setOpen('subscription')} />
        <ListRow icon="notifications-outline" label="Notification Preferences" onPress={() => setOpen('notifications')} last />
      </Card>
      <Card style={styles.group}>
        <ListRow icon="language-outline" label="Language Preference" value="English" onPress={() => setOpen('language')} />
        <ListRow icon="shield-checkmark-outline" label="Privacy & Security" onPress={() => setOpen('security')} />
        <ListRow icon="chatbox-ellipses-outline" label="Support & Feedback" onPress={() => setOpen('support')} last />
      </Card>
      <Card style={styles.group}>
        <ListRow icon="document-text-outline" label="Legal & Terms" onPress={() => setOpen('legal')} last />
      </Card>
      {!backend && medications.length === 0 ? (
        <Button
          title="Add sample data for a demo"
          variant="soft"
          onPress={async () => {
            await store.loadSampleData();
            Alert.alert('Sample data added', 'Medications, orders, an appointment and messages from the design are now in the app.');
          }}
          style={{ marginBottom: 16 }}
        />
      ) : null}
      <Card style={styles.group}>
        <ListRow icon="log-out-outline" label="LOG OUT" danger onPress={() => setOpen('logout')} last />
      </Card>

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
        <Text variant="title" style={{ marginBottom: 16 }}>Notification preferences</Text>
        {(
          [
            ['medication', 'Daily medication reminder'],
            ['refill', 'Refill alerts'],
            ['appointment', 'Appointment reminders'],
          ] as const
        ).map(([key, label]) => (
          <View key={key} style={styles.switchRow}>
            <Text variant="bodyStrong" style={{ flex: 1 }}>{label}</Text>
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
        <Button title="Manage reminders" style={{ marginTop: 20 }} onPress={() => { close(); router.push('/medications/add-reminder'); }} />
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
        onAction={() => { close(); router.push('/onboarding/pin'); }}
        secondaryLabel="Done"
      />
      <InfoSheet
        visible={open === 'support'}
        onClose={close}
        title="Support & feedback"
        body="For a medication or care question, contact your care team through confidential messaging."
        actionLabel="Message your care team"
        onAction={() => { close(); router.push('/telehealth/chat'); }}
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
          profile.anonymous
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
  profile: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 20 },
  group: { paddingVertical: 4, marginBottom: 16 },
  switchRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
});
