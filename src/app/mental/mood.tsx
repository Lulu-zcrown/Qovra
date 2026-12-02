import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { Header, Screen } from '@/components/Screen';
import { InfoSheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { moods } from '@/data/catalog';
import { mediumDate, timeOf } from '@/lib/dates';
import { uuid } from '@/lib/secure';
import { useStore } from '@/lib/store';
import type { MoodKey } from '@/lib/types';
import { colors, radius } from '@/theme/tokens';

export default function MoodTracker() {
  const { moods: entries, upsert } = useStore();
  const [mood, setMood] = useState<MoodKey | null>(null);
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);
  const history = [...entries].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 7);

  return (
    <Screen>
      <Header />
      <Text variant="title" style={{ fontSize: 24 }}>How are you feeling today?</Text>
      <Text variant="body" style={{ marginTop: 4, marginBottom: 20 }}>Choose the emoji that best suits your mood.</Text>
      <View style={styles.moods} accessibilityRole="radiogroup">
        {moods.map((m) => {
          const on = mood === m.key;
          return (
            <Pressable key={m.key} onPress={() => setMood(m.key)} style={[styles.mood, on && styles.moodOn]} accessibilityRole="radio" accessibilityLabel={m.label} accessibilityState={{ selected: on }}>
              <Text style={{ fontSize: 30 }}>{m.emoji}</Text>
              <Text variant="smallStrong" color={on ? colors.primary : colors.textMuted}>{m.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text variant="heading" style={{ fontSize: 16, marginTop: 24 }}>Why are you feeling this way?</Text>
      <Text variant="small" style={{ marginBottom: 10 }}>Express yourself here, it might be able to help you.</Text>
      <Field placeholder="A little more hopeful after checking in." value={note} onChangeText={setNote} multiline />
      <Button
        title="Save Mood"
        disabled={!mood}
        style={{ marginTop: 20 }}
        onPress={async () => {
          if (!mood) return;
          await upsert('moods', { id: uuid(), mood, note: note.trim(), at: new Date().toISOString() });
          setNote('');
          setSaved(true);
        }}
      />

      <Card style={[styles.row, { marginTop: 24, backgroundColor: colors.primaryTint, borderColor: colors.accent }]}>
        <Text variant="label" style={{ flex: 1 }}>Check out the articles we have for you.</Text>
        <Button title="Check it out" compact onPress={() => router.push('/mental')} />
      </Card>

      {history.length ? (
        <View style={{ marginTop: 24, gap: 10 }}>
          <Text variant="heading" style={{ fontSize: 16 }}>Recent check-ins</Text>
          {history.map((e) => {
            const m = moods.find((x) => x.key === e.mood);
            return (
              <Card key={e.id} style={styles.row}>
                <Text style={{ fontSize: 26 }}>{m?.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text variant="label">{m?.label}</Text>
                  {e.note ? <Text variant="small">{e.note}</Text> : null}
                </View>
                <Text variant="small">{mediumDate(new Date(e.at))}{'\n'}{timeOf(new Date(e.at))}</Text>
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
  moods: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  mood: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  moodOn: { borderColor: colors.accent, backgroundColor: colors.primaryTint },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
