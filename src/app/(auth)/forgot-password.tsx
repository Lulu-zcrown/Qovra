import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { useStore } from '@/lib/store';

export default function ForgotPassword() {
  const { requestCode } = useStore();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(undefined);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter your registered email.');
    setBusy(true);
    // Email only: accounts are made with an email, and the phone number is never
    // verified, so a code sent to a phone could not open any account.
    const res = await requestCode({ email });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    router.push('/verify');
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
        <Text variant="body">Enter your registered email below to get a code and set a new password.</Text>
      </View>
      <View style={{ marginTop: 24 }}>
        <Field
          label="Email address"
          icon="mail-outline"
          placeholder="lesliejones@gmail.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          value={email}
          onChangeText={setEmail}
          error={error}
        />
      </View>
      <Button title="Request OTP" onPress={submit} loading={busy} style={{ marginTop: 28 }} />
      <Text variant="small" center style={{ marginTop: 16 }}>
        Use your registered email to request a verification code.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  art: { width: '100%', height: 250 },
});
