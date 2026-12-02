import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Avatar } from '@/components/AvatarGrid';
import { TextLink } from '@/components/Button';
import { CodeInput } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { resetPinFor, useStore } from '@/lib/store';
import { colors } from '@/theme/tokens';

export default function Unlock() {
  const { unlock, profile, signOut, session } = useStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string>();
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (pin.length !== 4) return;
    unlock(pin).then((ok) => {
      if (ok) router.replace('/home');
      else {
        setTries((t) => t + 1);
        setError('That PIN isn’t right. Try again.');
        setPin('');
      }
    });
  }, [pin, unlock]);

  return (
    <Screen contentStyle={{ paddingTop: 100, alignItems: 'stretch' }}>
      <View style={{ alignItems: 'center', gap: 12, marginBottom: 40 }}>
        <Avatar index={profile?.avatar ?? 0} size={80} />
        <Text variant="title">Welcome back{profile && !profile.anonymous ? `, ${profile.name.split(' ')[0]}` : ''}</Text>
        <Text variant="body">Enter your 4 digit PIN to open Qovra</Text>
      </View>
      <CodeInput value={pin} onChange={(v) => { setPin(v); setError(undefined); }} secure autoFocus label="PIN" />
      {error ? (
        <Text variant="small" color={colors.danger} style={{ marginTop: 12 }} center>
          {error}
        </Text>
      ) : null}
      {tries >= 1 && profile && !profile.anonymous ? (
        <View style={{ marginTop: 32 }}>
          <TextLink
            title="Forgot PIN? Sign in again"
            onPress={async () => {
              // They'll set a new PIN after signing in with their password.
              if (session) await resetPinFor(session.userId);
              await signOut();
              router.replace('/sign-in');
            }}
          />
        </View>
      ) : null}
    </Screen>
  );
}
