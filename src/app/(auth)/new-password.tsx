import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Header, Screen } from '@/components/Screen';
import { InfoSheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { useStore } from '@/lib/store';
import { passwordRules } from '@/lib/validation';
import { colors } from '@/theme/tokens';

export default function NewPassword() {
  const { setNewPassword, session } = useStore();
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const rules = passwordRules(pw);

  const submit = async () => {
    if (rules.some((r) => !r.ok)) return setError('Your password needs to meet all three rules.');
    if (pw !== confirm) return setError('Passwords don’t match.');
    setBusy(true);
    const res = await setNewPassword(pw);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setDone(true);
  };

  return (
    <Screen>
      <Header />
      <Image
        source={require('@/assets/images/design/new-password.png')}
        style={{ width: '100%', height: 240 }}
        contentFit="contain"
        accessibilityLabel="Phone receiving a secure message"
      />
      <View style={{ gap: 8, marginTop: 16, marginBottom: 24 }}>
        <Text variant="title" style={{ fontSize: 24 }}>Create new password</Text>
        <Text variant="body">Your new password must be different from previously used passwords.</Text>
      </View>
      <Field placeholder="New password" secure value={pw} onChangeText={(t) => { setPw(t); setError(undefined); }} autoComplete="new-password" />
      <View style={{ gap: 6, marginVertical: 14 }}>
        {rules.map((r) => (
          <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name={r.ok ? 'checkmark-circle' : 'checkmark-circle-outline'} size={14} color={r.ok ? colors.success : colors.textSubtle} />
            <Text variant="small" color={colors.text}>{r.label}</Text>
          </View>
        ))}
      </View>
      <Field placeholder="Confirm password" secure value={confirm} onChangeText={(t) => { setConfirm(t); setError(undefined); }} error={error} autoComplete="new-password" />
      <Button title="Reset Password" onPress={submit} loading={busy} style={{ marginTop: 24 }} />
      <InfoSheet
        visible={done}
        onClose={() => setDone(false)}
        title="Password updated"
        body={session ? 'Your new password is saved.' : 'Use your new password to sign in.'}
        actionLabel={session ? 'Continue' : 'Back to sign in'}
        onAction={() => {
          setDone(false);
          router.replace(session ? '/' : '/sign-in');
        }}
      />
    </Screen>
  );
}
