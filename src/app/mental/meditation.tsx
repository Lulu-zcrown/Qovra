import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { colors, radius } from '@/theme/tokens';

const steps = [
  ['Find a quiet spot', 'Sit or lie down somewhere comfortable where you won’t be disturbed.'],
  ['Relax your body', 'Let your shoulders drop and soften your jaw and hands.'],
  ['Follow the circle', 'Breathe in as it grows, pause, then breathe out as it shrinks.'],
] as const;

export default function Meditation() {
  return (
    <Screen footer={<Button title="Start meditation" onPress={() => router.push('/mental/breathing')} />}>
      <Header backLabel="Back to Stress Relief" />
      <LinearGradient colors={['#2CB5D3', '#0C5963']} style={styles.hero}>
        <Ionicons name="leaf" size={44} color={colors.white} />
      </LinearGradient>
      <Text variant="title" style={{ marginTop: 20 }}>5-Minute Stress Relief Meditation</Text>
      <Text variant="small" style={{ marginTop: 4 }}>Guided breathing · 5 min · Beginner friendly</Text>
      <View style={styles.progress}>
        <Text variant="smallStrong">0:00</Text>
        <View style={styles.track} />
        <Text variant="smallStrong">5:00</Text>
      </View>

      <Text variant="heading" style={{ fontSize: 16, marginTop: 20, marginBottom: 6 }}>About</Text>
      <Text variant="body">
        A short, gentle session to calm your mind and body. Slow breathing can ease tension and help you feel more grounded.
      </Text>

      <Text variant="heading" style={{ fontSize: 16, marginTop: 20, marginBottom: 10 }}>Preparation</Text>
      <View style={{ gap: 10 }}>
        {steps.map(([title, text], i) => (
          <Card key={title} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <View style={styles.num}><Text variant="label" color={colors.white}>{i + 1}</Text></View>
            <View style={{ flex: 1 }}>
              <Text variant="label">{title}</Text>
              <Text variant="small">{text}</Text>
            </View>
          </Card>
        ))}
      </View>
      <Text variant="small" style={{ marginTop: 16 }}>
        Gentle reminder: breathe normally whenever you need to, and stop if you feel uncomfortable.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { height: 160, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center' },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 },
  track: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.border },
  num: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
});
