import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { moods, resourceCategories } from '@/data/catalog';
import { useStore } from '@/lib/store';
import { colors } from '@/theme/tokens';

export default function MentalHealth() {
  const { moods: entries } = useStore();
  const last = [...entries].sort((a, b) => b.at.localeCompare(a.at))[0];
  const lastMood = last ? moods.find((m) => m.key === last.mood) : null;

  return (
    <Screen>
      <Header />
      <Text variant="title" style={{ fontSize: 26 }}>Mental Health Resources</Text>
      <Text variant="body" style={{ marginTop: 4, marginBottom: 20 }}>Discover tips, videos and tools to boost your well being</Text>

      <Card style={styles.moodCard} onPress={() => router.push('/mental/mood')} accessibilityLabel="Track your mood today">
        <Text style={{ fontSize: 34 }}>{lastMood?.emoji ?? '🙂'}</Text>
        <View style={{ flex: 1 }}>
          <Text variant="label">Track Your Mood Today!</Text>
          <Text variant="small">{lastMood ? `Last check-in: ${lastMood.label}` : 'Tell us how you feel today.'}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
      </Card>

      <View style={{ gap: 14 }}>
        {resourceCategories.map((c) => (
          <Card key={c.slug} style={styles.row} onPress={() => router.push({ pathname: '/mental/[category]', params: { category: c.slug } })} accessibilityLabel={c.title}>
            <View style={[styles.icon, { backgroundColor: c.tint }]}>
              <Ionicons name={c.icon} size={24} color={colors.primary} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text variant="heading" style={{ fontSize: 16 }}>{c.title}</Text>
              <Text variant="small">{c.text}</Text>
              <Text variant="smallStrong" color={colors.accent} style={{ marginTop: 4 }}>{c.cta}</Text>
            </View>
          </Card>
        ))}
      </View>
      <Button title="Start a breathing break" variant="soft" style={{ marginTop: 20 }} onPress={() => router.push('/mental/breathing')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  moodCard: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 20, backgroundColor: colors.primaryTint, borderColor: colors.accent },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  icon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
