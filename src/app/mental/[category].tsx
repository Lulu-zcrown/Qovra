import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { resourceCategories, resources } from '@/data/catalog';
import { colors, radius } from '@/theme/tokens';

const MAP: Record<string, string[]> = {
  stress: ['work-stress', 'calm-routine', 'grounding'],
  anxiety: ['anxiety', 'grounding', 'breathing-guide'],
  sleep: ['sleep', 'calm-routine'],
  comedy: ['comedy'],
  'self-esteem': ['self-esteem'],
};

const TITLES: Record<string, string> = {
  stress: 'Stress Relief',
  anxiety: 'Easing Anxiety',
  sleep: 'Sleep Better',
  comedy: 'Lift Your Mood',
  'self-esteem': 'Self-Esteem',
};

export default function Category() {
  const { category } = useLocalSearchParams<{ category: string }>();
  const cat = resourceCategories.find((c) => c.slug === category) ?? resourceCategories[0];
  const items = (MAP[cat.slug] ?? []).map((s) => resources[s]).filter(Boolean);

  return (
    <Screen>
      <Header />
      <Text variant="title" style={{ fontSize: 26 }}>{TITLES[cat.slug] ?? cat.title}</Text>
      <Text variant="body" style={{ marginTop: 4, marginBottom: 20 }}>Discover tips, videos, and tools to boost your well-being.</Text>

      <LinearGradient colors={['#2CB5D3', '#0C5963']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.video}>
        <View style={styles.play}>
          <Ionicons name="play" size={26} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <Text variant="small" color="rgba(255,255,255,0.85)">Guided · 5 min</Text>
          <Text variant="heading" color={colors.white}>5-Minute Stress Relief Meditation</Text>
          <Button title="Watch now" variant="outline" compact style={{ alignSelf: 'flex-start', borderColor: colors.white }} onPress={() => router.push('/mental/meditation')} />
        </View>
      </LinearGradient>

      <Text variant="heading" style={{ fontSize: 16, marginTop: 24, marginBottom: 12 }}>Articles</Text>
      <View style={{ gap: 12 }}>
        {items.map((r) => (
          <Card key={r.slug} style={styles.row} onPress={() => router.push({ pathname: '/mental/article/[slug]', params: { slug: r.slug } })} accessibilityLabel={r.title}>
            <View style={styles.icon}>
              <Ionicons name="document-text-outline" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="label">{r.title}</Text>
              <Text variant="small" numberOfLines={2}>{r.body.split('\n')[0]}</Text>
            </View>
            <Text variant="smallStrong" color={colors.accent}>Read</Text>
          </Card>
        ))}
      </View>

      <Text variant="heading" style={{ fontSize: 16, marginTop: 24, marginBottom: 12 }}>Exercises</Text>
      <Card style={styles.row} onPress={() => router.push('/mental/breathing')} accessibilityLabel="Deep breathing exercises">
        <View style={[styles.icon, { backgroundColor: colors.mental }]}>
          <Ionicons name="leaf-outline" size={20} color={colors.mentalText} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="label">Deep Breathing Exercises</Text>
          <Text variant="small">A quick step-by-step guide to relaxation.</Text>
        </View>
        <Text variant="smallStrong" color={colors.accent}>Try it</Text>
      </Card>

      <Card style={[styles.row, { marginTop: 24, backgroundColor: colors.primaryTint, borderColor: colors.accent }]}>
        <View style={{ flex: 1 }}>
          <Text variant="label">Track Your Mood Today!</Text>
          <Text variant="small">Tell us how you feel after today’s experience.</Text>
        </View>
        <Button title="Save mood" compact onPress={() => router.push('/mental/mood')} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  video: { borderRadius: radius.xl, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 150 },
  play: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
