import { router } from 'expo-router';
import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Header, Screen } from '@/components/Screen';
import { InfoSheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { moods } from '@/data/catalog';
import { mediumDate, timeOf } from '@/lib/dates';
import { uuid } from '@/lib/secure';
import { useStore } from '@/lib/store';
import type { MoodKey } from '@/lib/types';
import { colors, fonts } from '@/theme/tokens';

export default function MoodTracker() {
  const { moods: entries, upsert } = useStore();
  const [mood, setMood] = useState<MoodKey | null>('great');
  const idx = Math.max(
    0,
    moods.findIndex((m) => m.key === mood),
  );
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);
  const history = [...entries].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 7);

  return (
    <Screen>
      <View style={{ marginTop: 16 }}>
        <Header />
      </View>
      <Text style={styles.title}>How are you feeling today?</Text>
      <Text style={styles.sub}>Choose the emoji that best suits your mood.</Text>

      {/* Big emoji carousel: the chosen mood in the middle, its neighbours faded at the sides. */}
      <View style={styles.carousel} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {[-1, 0, 1].map((o) => {
          const m = moods[(idx + o + moods.length) % moods.length];
          return (
            <Pressable key={o} onPress={() => setMood(m.key)} style={o === 0 ? styles.bigWrap : styles.sideWrap}>
              <Text style={o === 0 ? styles.big : styles.side}>{m.emoji}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.moods} accessibilityRole="radiogroup">
        {moods.map((m) => {
          const on = mood === m.key;
          return (
            <Pressable
              key={m.key}
              onPress={() => setMood(m.key)}
              style={[styles.mood, on && styles.moodOn]}
              accessibilityRole="radio"
              accessibilityLabel={m.label}
              accessibilityState={{ selected: on }}
            >
              <Text style={{ fontSize: 21 }}>{m.emoji}</Text>
              <Text style={styles.moodLabel}>{m.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.h2}>Why are you feeling this way?</Text>
      <Text style={styles.sub}>Express yourself here, it might be able to help you.</Text>
      <TextInput
        style={styles.input}
        placeholder="A little more hopeful after checking in."
        placeholderTextColor="#16363D"
        value={note}
        onChangeText={setNote}
        accessibilityLabel="Why are you feeling this way?"
      />
      <Button
        title="Save Mood"
        disabled={!mood}
        style={{ marginTop: 12 }}
        onPress={async () => {
          if (!mood) return;
          await upsert('moods', { id: uuid(), mood, note: note.trim(), at: new Date().toISOString() });
          setNote('');
          setSaved(true);
        }}
      />

      <View style={styles.articles}>
        <Image source={require('@/assets/images/design/mood-articles.jpg')} style={StyleSheet.absoluteFill} contentFit="cover" />
        <Pressable
          onPress={() => router.push('/mental')}
          style={styles.checkBtn}
          accessibilityRole="button"
          accessibilityLabel="Check out the articles we have for you"
        />
      </View>

      {history.length ? (
        <View style={{ marginTop: 24, gap: 10 }}>
          <Text variant="heading" style={{ fontSize: 16 }}>
            Recent check-ins
          </Text>
          {history.map((e) => {
            const m = moods.find((x) => x.key === e.mood);
            return (
              <Card key={e.id} style={styles.row}>
                <Text style={{ fontSize: 26 }}>{m?.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text variant="label">{m?.label}</Text>
                  {e.note ? <Text variant="small">{e.note}</Text> : null}
                </View>
                <Text variant="small">
                  {mediumDate(new Date(e.at))}
                  {'\n'}
                  {timeOf(new Date(e.at))}
                </Text>
              </Card>
            );
          })}
        </View>
      ) : null}

      <InfoSheet
        visible={saved}
        onClose={() => setSaved(false)}
        title="Your check-in is saved"
        body="You made time for yourself today."
        actionLabel="Keep exploring"
        onAction={() => {
          setSaved(false);
          router.push('/mental');
        }}
        secondaryLabel="Done"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.semibold, fontSize: 22, color: '#16363D', marginTop: 20 },
  sub: { fontFamily: fonts.regular, fontSize: 12, color: '#16363D', marginTop: 10 },
  carousel: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: -24,
    paddingLeft: 28,
    height: 170,
    overflow: 'hidden',
    marginTop: 12,
  },
  bigWrap: { width: 140, alignItems: 'center' },
  sideWrap: { width: 96, alignItems: 'center', opacity: 0.35 },
  big: { fontSize: 112, lineHeight: 140 },
  side: { fontSize: 76, lineHeight: 100 },
  moods: { flexDirection: 'row', justifyContent: 'space-between', gap: 6, marginTop: 10 },
  mood: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    height: 72,
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DDE7E8',
    backgroundColor: colors.white,
  },
  moodOn: { borderColor: colors.primary, backgroundColor: '#E8F4F5' },
  moodLabel: { fontFamily: fonts.regular, fontSize: 10.5, color: '#16363D' },
  h2: { fontFamily: fonts.semibold, fontSize: 20, color: '#16363D', marginTop: 28 },
  input: {
    height: 37,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDE7E8',
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    fontFamily: fonts.regular,
    fontSize: 13.5,
    color: '#16363D',
    marginTop: 14,
  },
  articles: { height: 138, borderRadius: 16, overflow: 'hidden', marginTop: 22 },
  checkBtn: { position: 'absolute', left: 16, top: 86, width: 112, height: 36, borderRadius: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
