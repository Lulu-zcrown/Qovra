import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Button, TextLink } from '@/components/Button';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { useStore } from '@/lib/store';
import { colors, radius } from '@/theme/tokens';

export default function SignIn() {
  const { signIn } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!email.includes('@')) return setError('Enter the email you signed up with.');
    if (!password) return setError('Enter your password.');
    setBusy(true);
    const res = await signIn(email, password);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    router.replace('/');
  };

  const social = (name: string) =>
    Alert.alert(`${name} sign-in`, `${name} sign-in will be available once the app is connected to its login service.`);

  return (
    <Screen contentStyle={{ paddingTop: 64 }}>
      <View style={{ gap: 8, marginBottom: 40 }}>
        <Text variant="display">Sign In</Text>
        <Text variant="body">Welcome Back 👋</Text>
      </View>
      <View style={{ gap: 24 }}>
        <Field
          label="Email"
          icon="mail-outline"
          placeholder="lesliejones@gmail.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          value={email}
          onChangeText={(t) => {
            setEmail(t);
            setError(undefined);
          }}
        />
        <Field
          label="Password"
          icon="lock-closed-outline"
          placeholder="••••••••"
          secure
          autoComplete="password"
          value={password}
          onChangeText={(t) => {
            setPassword(t);
            setError(undefined);
          }}
          error={error}
          onSubmitEditing={submit}
        />
      </View>
      <View style={{ gap: 10, marginTop: 28 }}>
        <Button title="Sign In" onPress={submit} loading={busy} />
        <TextLink title="Forgot your password?" color={colors.text} onPress={() => router.push('/forgot-password')} />
      </View>
      <View style={{ gap: 20, marginTop: 28, alignItems: 'center' }}>
        <Text variant="smallStrong">Or sign in with</Text>
        <View style={styles.socialRow}>
          <Pressable style={styles.social} onPress={() => social('Google')} accessibilityLabel="Sign in with Google">
            <Ionicons name="logo-google" size={28} color="#4285F4" />
          </Pressable>
          <Pressable style={styles.social} onPress={() => social('Apple')} accessibilityLabel="Sign in with Apple">
            <Ionicons name="logo-apple" size={30} color="#000" />
          </Pressable>
        </View>
        <Pressable onPress={() => router.replace('/sign-up')} accessibilityRole="link">
          <Text variant="smallStrong" style={{ fontSize: 13, color: colors.slate }}>
            Do not have an Account? <Text variant="smallStrong" style={{ fontSize: 13 }} color={colors.accent}>Sign Up</Text>
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  socialRow: { flexDirection: 'row', gap: 14, alignSelf: 'stretch' },
  social: {
    flex: 1,
    height: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
