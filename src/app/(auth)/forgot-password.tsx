import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { useStore } from '@/lib/store';
import { colors, radius } from '@/theme/tokens';

export default function ForgotPassword() {
  const { requestCode } = useStore();
  const [mode, setMode] = useState<'phone' | 'email'>('phone');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(undefined);
    const digits = phone.replace(/\D/g, '');
    if (mode === 'phone' && digits.length < 7) return setError('Enter your phone number.');
    if (mode === 'email' && !/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter your registered email.');
    setBusy(true);
    const target = mode === 'phone' ? { phone: `+234${digits.replace(/^(234|0)/, '')}` } : { email };
    const res = await requestCode(target);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    router.push({ pathname: '/verify', params: { via: mode } });
  };

  return (
    <Screen>
      <Header />
      <Image
        source={require('@/assets/images/design/forgot-password.png')}
        style={styles.art}
        contentFit="contain"
        accessibilityLabel="Person trying to remember a password"
      />
      <View style={{ gap: 8, marginTop: 16 }}>
        <Text variant="title" style={{ fontSize: 24 }}>Forgot your password?</Text>
        <Text variant="body">Enter your registered email or phone number below to retrieve password.</Text>
      </View>
      <View style={styles.toggle} accessibilityRole="tablist">
        {(['phone', 'email'] as const).map((m) => (
          <Pressable
            key={m}
            accessibilityRole="tab"
            accessibilityState={{ selected: mode === m }}
            onPress={() => {
              setMode(m);
              setError(undefined);
            }}
            style={[styles.tab, mode === m && styles.tabActive]}>
            <Text variant="bodyStrong" color={mode === m ? colors.text : colors.textMuted}>
              {m === 'phone' ? 'Phone number' : 'Email'}
            </Text>
          </Pressable>
        ))}
      </View>
      {mode === 'phone' ? (
        <Field
          label="Phone Number"
          placeholder="871 378 4389"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
          error={error}
          left={
            <View style={styles.flag} accessibilityLabel="Nigeria, +234">
              <Text style={{ fontSize: 20 }}>🇳🇬</Text>
              <Text variant="bodyStrong">+234</Text>
            </View>
          }
        />
      ) : (
        <Field
          label="Email address"
          icon="mail-outline"
          placeholder="lesliejones@gmail.com"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
          error={error}
        />
      )}
      <Button title="Request OTP" onPress={submit} loading={busy} style={{ marginTop: 28 }} />
      <Text variant="small" center style={{ marginTop: 16 }}>
        {mode === 'phone'
          ? 'By providing your phone number, I hereby agree to the terms and conditions of this app in use.'
          : 'Use your registered email to request a verification code.'}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  art: { width: '100%', height: 250 },
  toggle: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    marginTop: 20,
    marginBottom: 24,
  },
  tab: { flex: 1, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tabActive: { backgroundColor: colors.primaryTint },
  flag: {
    height: 56,
    paddingHorizontal: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
