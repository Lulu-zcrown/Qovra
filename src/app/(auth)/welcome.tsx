import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { colors } from '@/theme/tokens';

export default function Welcome() {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.root}>
      <View style={styles.hero}>
        <Image
          source={require('@/assets/images/design/splash-hero.png')}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition="top"
          accessibilityLabel="Two friendly doctors in a clinic"
        />
        <LinearGradient colors={['rgba(245,248,248,0)', colors.background]} style={styles.fade} />
      </View>
      <View style={[styles.body, { paddingBottom: insets.bottom + 24 }]}>
        <View style={{ gap: 16 }}>
          <Text variant="display">Welcome to Qovra.</Text>
          <Text variant="body" style={{ color: colors.text }}>
            Your secure and Private support for living with HIV. Access tools, mental health resources, and telehealth
            anytime, anywhere. Take charge of your health with confidence
          </Text>
        </View>
        <View style={styles.actions}>
          <Button title="Sign Up" variant="outline" style={styles.flex} onPress={() => router.push('/sign-up')} />
          <Button title="Sign In" style={styles.flex} onPress={() => router.push('/sign-in')} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  hero: { height: '55%', overflow: 'hidden' },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 120 },
  body: { flex: 1, paddingHorizontal: 24, justifyContent: 'space-between', paddingTop: 8 },
  actions: { flexDirection: 'row', gap: 14 },
  flex: { flex: 1 },
});
