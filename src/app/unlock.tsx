import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Avatar } from '@/components/AvatarGrid';
import { TextLink } from '@/components/Button';
import { CodeInput } from '@/components/Field';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { InfoSheet } from '@/components/Sheet';
import { pinError } from '@/lib/secure';
import { resetPinFor, useStore } from '@/lib/store';
import { colors } from '@/theme/tokens';

export default function Unlock() {
  const { unlock, profile, signOut, session } = useStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string>();
  const [tries, setTries] = useState(0);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    if (pin.length !== 4) return;
    unlock(pin).then(async (ok) => {
      if (ok) return router.replace('/home');
      setTries((t) => t + 1);
      setPin('');
      setError(session ? await pinError(session.userId) : undefined);
    });
  }, [pin, unlock, session]);

  // People who sign up with an email can also choose to be anonymous in the community,
  // so the email decides whether they can get back in, not the anonymous setting.
  const canSignInAgain = !!(session?.email ?? profile?.email);
  const startOver = async () => {
    // They'll set a new PIN after signing in with their password.
    if (session) await resetPinFor(session.userId);
    await signOut();
    router.replace(canSignInAgain ? '/sign-in' : '/welcome');
  };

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
      {tries >= 1 && profile ? (
        <View style={{ marginTop: 32 }}>
          <TextLink
            title={canSignInAgain ? 'Forgot PIN? Sign in again' : 'Forgot PIN?'}
            onPress={() => (canSignInAgain ? startOver() : setAsking(true))}
          />
        </View>
      ) : null}
      <InfoSheet
        visible={asking}
        onClose={() => setAsking(false)}
        title="Start a new account?"
        body="This anonymous account has no email, so we can’t check that it’s yours. You can start a new account, but you won’t be able to get back into this one."
        actionLabel="Start a new account"
        destructive
        onAction={() => {
          setAsking(false);
          startOver();
        }}
        secondaryLabel="Try my PIN again"
      />
    </Screen>
  );
}
