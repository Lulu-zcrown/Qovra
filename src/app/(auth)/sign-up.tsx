import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { InfoSheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { useStore } from '@/lib/store';
import { passwordRules } from '@/lib/validation';
import { colors } from '@/theme/tokens';

export default function SignUp() {
  const { signUp, signInAnonymously } = useStore();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', phone: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});
  const [busy, setBusy] = useState(false);
  const [legal, setLegal] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async () => {
    const e: typeof errors = {};
    if (!form.name.trim()) e.name = 'Enter your name. A nickname is fine.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Enter a valid email address.';
    if (passwordRules(form.password).some((r) => !r.ok))
      e.password = 'Use at least 8 characters, with a number and a special character.';
    if (form.confirm !== form.password) e.confirm = 'Passwords don’t match.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const res = await signUp({ name: form.name.trim(), email: form.email, password: form.password, phone: form.phone.trim() || undefined });
    setBusy(false);
    if (!res.ok) return setErrors({ email: res.error });
    router.replace('/');
  };

  const anonymous = async () => {
    setBusy(true);
    const res = await signInAnonymously();
    setBusy(false);
    if (res.ok) router.replace('/');
    else setErrors({ email: res.error });
  };

  return (
    <Screen contentStyle={{ paddingTop: 40 }}>
      <View style={{ gap: 8, marginBottom: 32 }}>
        <Text variant="display">Create Account</Text>
        <Text variant="body">Provide your info</Text>
      </View>
      <View style={{ gap: 20 }}>
        <Field label="Full Name" icon="person-outline" placeholder="Leslie Jones" value={form.name} onChangeText={set('name')} error={errors.name} autoComplete="name" />
        <Field label="Email" icon="mail-outline" placeholder="lesliejones@gmail.com" value={form.email} onChangeText={set('email')} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        <Field label="Password" icon="lock-closed-outline" placeholder="••••••••" secure value={form.password} onChangeText={set('password')} error={errors.password} autoComplete="new-password" />
        <Field label="Confirm Password" icon="lock-closed-outline" placeholder="••••••••" secure value={form.confirm} onChangeText={set('confirm')} error={errors.confirm} autoComplete="new-password" />
        <Field label="Phone Number" icon="call-outline" placeholder="+234 871 378 4389" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" autoComplete="tel" />
      </View>
      <View style={{ gap: 12, marginTop: 28 }}>
        <Button title="Sign Up" onPress={submit} loading={busy} />
        <Text variant="smallStrong" center>
          Or
        </Text>
        <Button title="Set Up Anonymous Account" variant="outline" onPress={anonymous} disabled={busy} />
        <Pressable onPress={() => setLegal(true)} accessibilityRole="link">
          <Text variant="small" center style={{ marginTop: 4 }}>
            By Signing Up, you agree to our <Text variant="smallStrong" color={colors.accent}>Terms of Service</Text> and{' '}
            <Text variant="smallStrong" color={colors.accent}>Privacy Policy</Text>.
          </Text>
        </Pressable>
        <Pressable onPress={() => router.replace('/sign-in')} accessibilityRole="link" style={{ marginTop: 8 }}>
          <Text variant="smallStrong" center style={{ fontSize: 13, color: colors.slate }}>
            Already have an Account? <Text variant="smallStrong" style={{ fontSize: 13 }} color={colors.accent}>Sign In</Text>
          </Text>
        </Pressable>
      </View>
      <InfoSheet
        visible={legal}
        onClose={() => setLegal(false)}
        title="Privacy comes first"
        body="Your health information belongs to you. Qovra only uses it to run your reminders, refills and care, never shares it without your consent, and lets you stay anonymous in community spaces."
        actionLabel="Close"
      />
    </Screen>
  );
}
