import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { colors, fonts } from '@/theme/tokens';

const ink = '#16363D';
const grey = '#61777D';

const steps = [
  ['Find a comfortable seat', 'Rest your feet and relax your shoulders.'],
  ['Make space for yourself', 'Choose a quiet spot with fewer distractions.'],
  ['Go at your own pace', 'Keep your eyes open or gently close them.'],
] as const;

// Matches the "Stress relief meditation" frame.
export default function Meditation() {
  const start = () => router.push('/mental/breathing');
  return (
    <Screen>
      <View style={{ marginTop: 16 }}>
        <Header backLabel="Stress Relief" />
      </View>
      <Text style={styles.title}>5-Minute Stress Relief Meditation</Text>
      <Text style={styles.kicker}>GUIDED MEDITATION · 5 MIN</Text>

      <View style={styles.card}>
        <Pressable onPress={start} accessibilityRole="button" accessibilityLabel="Play meditation">
          <Image source={require('@/assets/images/design/meditation.jpg')} style={styles.video} contentFit="cover" />
        </Pressable>
        <View style={styles.progress}>
          <Text style={styles.time}>0:00</Text>
          <View style={styles.track}>
            <View style={styles.knob} />
          </View>
          <Text style={styles.time}>5:00</Text>
        </View>
      </View>

      <Text style={styles.h2}>A little pause for your mind</Text>
      <Text style={styles.body}>
        Let go of tension with a short guided meditation. Slow your breathing and gently bring your attention back to the present.
      </Text>

      <View style={[styles.card, { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 20, marginTop: 30 }]}>
        <Text style={[styles.h2, { fontSize: 17, marginTop: 0, marginBottom: 14 }]}>Before you begin</Text>
        <View style={{ gap: 18 }}>
          {steps.map(([title, text], i) => (
            <View key={title} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <View style={styles.num}>
                <Text style={styles.numText}>{i + 1}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.stepTitle}>{title}</Text>
                <Text style={styles.stepText}>{text}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      <Button title="Start meditation" onPress={start} style={{ marginTop: 30 }} />
      <Text style={styles.note}>Take these five minutes just for you.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.semibold, fontSize: 25, lineHeight: 36, color: ink, marginTop: 8 },
  kicker: { fontFamily: fonts.medium, fontSize: 11.5, color: grey, marginTop: 12, letterSpacing: 0.2 },
  card: { backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: '#DDE7E8', padding: 11, marginTop: 30 },
  video: { width: '100%', aspectRatio: 636 / 344, borderRadius: 12 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 20, paddingHorizontal: 2, marginTop: 14, marginBottom: 6 },
  time: { fontFamily: fonts.regular, fontSize: 11.5, color: grey },
  track: { flex: 1, height: 3, borderRadius: 2, backgroundColor: '#DDE7E8', justifyContent: 'center' },
  knob: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.primary },
  h2: { fontFamily: fonts.semibold, fontSize: 19, color: ink, marginTop: 34 },
  body: { fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 22, color: grey, marginTop: 14 },
  num: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#E8F4F5', alignItems: 'center', justifyContent: 'center' },
  numText: { fontFamily: fonts.medium, fontSize: 11, color: colors.primary },
  stepTitle: { fontFamily: fonts.semibold, fontSize: 12.5, color: ink },
  stepText: { fontFamily: fonts.regular, fontSize: 10.5, color: grey, marginTop: 4 },
  note: { fontFamily: fonts.regular, fontSize: 11, color: grey, textAlign: 'center', marginTop: 18 },
});
