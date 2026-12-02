import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, TextLink } from '@/components/Button';
import { Field } from '@/components/Field';
import { Header, Screen } from '@/components/Screen';
import { InfoSheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { useStore } from '@/lib/store';
import { colors } from '@/theme/tokens';

export default function AssignedProvider() {
  const { profile, updateProfile } = useStore();
  const p = profile?.provider;
  const [form, setForm] = useState({
    name: p?.name ?? '',
    specialty: p?.specialty ?? '',
    phone: p?.phone ?? '',
    location: p?.location ?? '',
    email: p?.email ?? '',
  });
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setError(undefined);
  };

  const save = async () => {
    if (!form.name.trim() || !form.phone.trim()) return setError('Add at least your provider’s name and phone number.');
    await updateProfile({ provider: { ...form, doctorId: p?.doctorId, email: form.email.trim() || undefined } });
    setSaved(true);
  };

  return (
    <Screen
      footer={
        <View style={{ gap: 12 }}>
          <Button title="Save" onPress={save} />
          <TextLink
            title="Clear form"
            color={colors.textMuted}
            onPress={() => setForm({ name: '', specialty: '', phone: '', location: '', email: '' })}
          />
        </View>
      }>
      <Header title="Assigned Health Provider Details" />
      <Text variant="body" style={{ marginBottom: 20 }}>
        Add the clinic or doctor who looks after you, or{' '}
        <Text variant="label" color={colors.accent} onPress={() => router.push('/telehealth/providers')}>
          choose a Qovra provider
        </Text>
        .
      </Text>
      <View style={{ gap: 18 }}>
        <Field label="Provider’s Name" placeholder="Dr Tyrone" value={form.name} onChangeText={set('name')} />
        <Field label="Specialty" placeholder="General Practitioner" value={form.specialty} onChangeText={set('specialty')} />
        <Field label="Phone number" placeholder="0901 111 2234" keyboardType="phone-pad" value={form.phone} onChangeText={set('phone')} />
        <Field label="Country/State" placeholder="Lagos, Nigeria" value={form.location} onChangeText={set('location')} />
        <Field label="Email (optional)" placeholder="care@example.com" keyboardType="email-address" autoCapitalize="none" value={form.email} onChangeText={set('email')} error={error} />
      </View>
      <InfoSheet
        visible={saved}
        onClose={() => setSaved(false)}
        title="Provider saved"
        body="Your care provider is ready. Choose a time for your consultation."
        actionLabel="Book an appointment"
        onAction={() => {
          setSaved(false);
          router.replace('/telehealth/book');
        }}
        secondaryLabel="Not now"
      />
    </Screen>
  );
}
