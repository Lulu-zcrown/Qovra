import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { CodeInput } from '@/components/Field';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { useStore } from '@/lib/store';
import { colors } from '@/theme/tokens';

export default function CreatePin() {
  const { setPin, updateProfile, pinSet, profile } = useStore();
  const changing = pinSet && !!profile?.onboarded;
  const [pin, setPinValue] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string>();

  const submit = async () => {
    if (pin.length !== 4) return setError('Enter a 4 digit PIN.');
    if (pin !== confirm) return setError('The PINs don’t match. Try again.');
    await setPin(pin);
    if (changing) router.back();
    else router.replace('/');
  };

  return (
    <Screen footer={<Button title="Confirm" onPress={submit} disabled={pin.length < 4 || confirm.length < 4} />}>
      <Header onBack={changing ? undefined : () => updateProfile({ avatar: -1 }).then(() => router.replace('/'))} />
      <Text variant="title" style={{ fontSize: 24, marginTop: 24, marginBottom: 8 }}>
        {changing ? 'Change your PIN' : 'Create your PIN'}
      </Text>
      <Text variant="body" style={{ marginBottom: 32 }}>
        You’ll use this PIN to open Qovra, so your health information stays private.
      </Text>
      <View style={{ gap: 32 }}>
        <CodeInput label="Insert your 4 digit PIN" value={pin} onChange={(v) => { setPinValue(v); setError(undefined); }} secure autoFocus />
        <CodeInput label="Re-Insert your 4 digit PIN" value={confirm} onChange={(v) => { setConfirm(v); setError(undefined); }} secure />
      </View>
      {error ? (
        <Text variant="small" color={colors.danger} style={{ marginTop: 16 }}>
          {error}
        </Text>
      ) : null}
    </Screen>
  );
}
