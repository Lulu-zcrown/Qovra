import { router } from 'expo-router';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { Field } from '@/components/Field';
import { BigButton, SoftButton } from '@/components/Flow';
import { Screen } from '@/components/Screen';
import { InfoSheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { useStore } from '@/lib/store';
import { fonts } from '@/theme/tokens';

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
        <View style={{ flexDirection: 'row', gap: 13 }}>
          <BigButton title="Save" onPress={save} style={{ flex: 1.3 }} />
          <SoftButton
            title="Clear form"
            onPress={() => setForm({ name: '', specialty: '', phone: '', location: '', email: '' })}
            style={{ flex: 1, height: 56, borderRadius: 16 }}
            textStyle={{ fontFamily: fonts.semibold, fontSize: 16, letterSpacing: 0.8 }}
          />
        </View>
      }
    >
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/telehealth'))}
        accessibilityRole="button"
        accessibilityLabel="Back"
        style={styles.back}
      >
        <Ionicons name="chevron-back" size={18} color="#4B5D7A" />
      </Pressable>
      <Text style={styles.title}>Assigned Health Provider Details</Text>
      <View style={{ gap: 18 }}>
        <Field label="Provider’s Name" placeholder="Dr Tyrone" value={form.name} onChangeText={set('name')} />
        <Field label="Specialty" placeholder="General Practitioner" value={form.specialty} onChangeText={set('specialty')} />
        <View style={{ flexDirection: 'row', gap: 15 }}>
          <View style={{ flex: 1 }}>
            <Field label="Phone number" placeholder="0901 111 2234" keyboardType="phone-pad" value={form.phone} onChangeText={set('phone')} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Country/State" placeholder="Lagos, Nigeria" value={form.location} onChangeText={set('location')} />
          </View>
        </View>
        <Field
          label="Email (optional)"
          placeholder="care@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          value={form.email}
          onChangeText={set('email')}
          error={error}
        />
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

const styles = StyleSheet.create({
  back: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: '#DDE7E8', alignItems: 'center', justifyContent: 'center', marginTop: 30 },
  title: { fontFamily: fonts.semibold, fontSize: 20, color: '#16363D', marginTop: 32, marginBottom: 72, marginLeft: 4 },
});
