import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { TextLink } from '@/components/Button';
import { CodeInput } from '@/components/Field';
import { Header, Screen } from '@/components/Screen';
import { InfoSheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { useStore } from '@/lib/store';
import { colors } from '@/theme/tokens';

export default function Verify() {
  const { verifyCode, requestCode, codeLength, backend } = useStore();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [resent, setResent] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (code.length !== codeLength || busy) return;
    (async () => {
      setBusy(true);
      const res = await verifyCode(code);
      setBusy(false);
      if (!res.ok) {
        setError(res.error);
        setCode('');
        return;
      }
      router.replace('/new-password');
    })();
  }, [code, codeLength, busy, verifyCode]);

  const resend = async () => {
    setError(undefined);
    const res = await requestCode();
    if (res.ok) setResent(true);
    else setError(res.error);
  };

  return (
    <Screen>
      <Header />
      <Image
        source={require('@/assets/images/design/otp.png')}
        style={{ width: '100%', height: 250 }}
        contentFit="contain"
        accessibilityLabel="Laptop showing a verification code"
      />
      <View style={{ gap: 8, marginTop: 16, marginBottom: 32 }}>
        <Text variant="title" style={{ fontSize: 24 }}>Verification Code</Text>
        <Text variant="body">
          We have sent your OTP verification code to your email address.
        </Text>
      </View>
      <CodeInput length={codeLength} value={code} onChange={(v) => { setCode(v); setError(undefined); }} autoFocus label="Verification code" />
      {error ? (
        <Text variant="small" color={colors.danger} style={{ marginTop: 12 }}>
          {error}
        </Text>
      ) : null}
      <View style={{ marginTop: 24, gap: 8, alignItems: 'center' }}>
        <Text variant="smallStrong">Didn’t receive a code?</Text>
        <TextLink title="Resend code" onPress={resend} />
      </View>
      <InfoSheet
        visible={resent}
        onClose={() => setResent(false)}
        title="Code sent again"
        body={backend ? 'Check your messages for a new code. It can take a minute to arrive.' : 'This preview isn’t connected to a messaging service yet. Use the code 1234.'}
        actionLabel="Back to verification"
      />
    </Screen>
  );
}
