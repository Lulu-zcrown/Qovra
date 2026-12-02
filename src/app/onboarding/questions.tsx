import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { OptionCard } from '@/components/Card';
import { Header, Screen } from '@/components/Screen';
import { Select } from '@/components/Select';
import { Text } from '@/components/Text';
import { ensurePermission } from '@/lib/notifications';
import { useStore } from '@/lib/store';
import type { Answers } from '@/lib/types';
import { colors, radius, shadow } from '@/theme/tokens';

type Q = { key: keyof Answers; question: string; options: string[] };

const steps: { title: string; subtitle: string; questions: Q[] }[] = [
  {
    title: 'Medication and Delivery Set-up',
    subtitle: 'Would you like to set up your medication Reminder and Delivery Address now?',
    questions: [],
  },
  {
    title: 'Health Status and Medication Management',
    subtitle: 'Help us tailor the app to your health needs.',
    questions: [
      { key: 'diagnosed', question: 'When were you diagnosed with HIV?', options: ['Less than 6 months ago', '6 to 12 months ago', '1 to 5 years ago', 'More than 5 years ago', 'Prefer not to say'] },
      { key: 'takingArt', question: 'Are you currently taking ART?', options: ['Yes', 'No', 'I’m about to start', 'Prefer not to say'] },
      { key: 'adherence', question: 'How often do you take your medication as prescribed?', options: ['Every day', 'Most days', 'Some days', 'Rarely', 'I’m not on medication yet'] },
    ],
  },
  {
    title: 'Health Care and Support needs',
    subtitle: 'What features are you most interested in?',
    questions: [
      { key: 'regularProvider', question: 'Do you have regular access to a HIV care provider?', options: ['Yes', 'No', 'I’m looking for one'] },
      { key: 'telehealth', question: 'Are you interested in telehealth consultations?', options: ['Yes', 'Maybe later', 'No'] },
      { key: 'mentalHealth', question: 'Would you like access to mental health resources or counseling?', options: ['Talking to a counsellor', 'Peer support groups', 'Self-help resources', 'Not right now'] },
    ],
  },
  {
    title: 'Privacy Settings and Consent',
    subtitle: 'Your privacy is important to us. Please set your privacy preferences.',
    questions: [
      { key: 'communityAnonymous', question: 'Would you like to remain anonymous in community discussions', options: ['Yes, keep me anonymous', 'No, show my name'] },
      { key: 'dataSharing', question: 'Consent to data usage for improving your experience', options: ['Yes, I consent', 'No, don’t use my data'] },
      { key: 'deliveryPreference', question: 'Would you prefer a delivery for your drugs or pick-up?', options: ['Delivery', 'Pick-up', 'Decide each time'] },
    ],
  },
];

export default function Questions() {
  const { profile, updateProfile } = useStore();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(profile?.answers ?? {});
  const [welcome, setWelcome] = useState(false);
  const s = steps[step];
  const last = step === steps.length - 1;

  const canContinue = step === 0 ? !!answers.setupNow : true;

  const finish = async () => {
    await updateProfile({
      answers,
      onboarded: true,
      anonymous: profile?.anonymous || answers.communityAnonymous?.startsWith('Yes') || false,
    });
    if (answers.setupNow === 'yes') ensurePermission().catch(() => {});
    setWelcome(true);
  };

  useEffect(() => {
    if (!welcome) return;
    const t = setTimeout(() => {
      router.replace(answers.setupNow === 'yes' ? '/medications/add' : '/home');
    }, 1400);
    return () => clearTimeout(t);
  }, [welcome, answers.setupNow]);

  return (
    <Screen
      footer={
        <View style={{ gap: 20 }}>
          <View style={styles.progress}>
            {steps.map((_, i) => (
              <View key={i} style={[styles.bar, i <= step && styles.barActive]} />
            ))}
          </View>
          <View style={styles.footerRow}>
            <Text variant="smallStrong" color={colors.textMuted}>
              {step + 1} of {steps.length}
            </Text>
            <Button
              title={last ? 'Get Started' : 'Next'}
              style={{ width: 200 }}
              disabled={!canContinue}
              onPress={() => (last ? finish() : setStep(step + 1))}
            />
          </View>
        </View>
      }>
      <Header onBack={step > 0 ? () => setStep(step - 1) : () => router.replace('/onboarding/pin')} />
      <Text variant="title" style={{ fontSize: 24, lineHeight: 34, marginTop: 24 }}>
        {s.title}
      </Text>
      <Text variant="body" style={{ marginTop: 16, marginBottom: 24 }}>
        {s.subtitle}
      </Text>
      {step === 0 ? (
        <View style={{ gap: 16 }}>
          <OptionCard label="Yes" selected={answers.setupNow === 'yes'} onPress={() => setAnswers({ ...answers, setupNow: 'yes' })} />
          <OptionCard label="Maybe later" selected={answers.setupNow === 'later'} onPress={() => setAnswers({ ...answers, setupNow: 'later' })} />
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {s.questions.map((q) => (
            <Select
              key={q.key}
              question={q.question}
              options={q.options}
              value={answers[q.key] as string | undefined}
              onChange={(v) => setAnswers({ ...answers, [q.key]: v })}
            />
          ))}
          <Text variant="small" color={colors.primary} style={{ marginTop: 12 }}>
            All questions are optional. You can change your answers later in your profile.
          </Text>
        </View>
      )}
      <Modal visible={welcome} transparent animationType="fade">
        <View style={styles.welcomeBg}>
          <View style={styles.oval} />
          <View style={styles.welcomeCard}>
            <Text variant="display">WELCOME! 🎉</Text>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', gap: 14 },
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.border },
  barActive: { backgroundColor: colors.accent },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  welcomeBg: { flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  oval: { position: 'absolute', width: '120%', height: '72%', borderRadius: 400, backgroundColor: colors.primaryTint },
  welcomeCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 28,
    paddingVertical: 24,
    ...shadow.card,
  },
});
