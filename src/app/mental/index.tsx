import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { resourceCategories } from '@/data/catalog';
import { colors, fonts } from '@/theme/tokens';

// Photos cropped from the "Mental Health Articles" frame.
const photos: Record<string, number> = {
  stress: require('@/assets/images/design/mh-stress.jpg'),
  anxiety: require('@/assets/images/design/mh-anxiety.jpg'),
  sleep: require('@/assets/images/design/mh-sleep.jpg'),
  comedy: require('@/assets/images/design/mh-comedy.jpg'),
  'self-esteem': require('@/assets/images/design/mh-esteem.jpg'),
};

export default function MentalHealth() {
  return (
    <Screen>
      <View style={{ marginTop: 16 }}>
        <Header />
      </View>
      <Text style={styles.title}>Mental Health Resources</Text>
      <Text style={styles.sub}>Discover tips, videos and tools to boost your well being</Text>

      <View style={{ gap: 12 }}>
        {resourceCategories.map((c) => {
          const open = () => router.push({ pathname: '/mental/[category]', params: { category: c.slug } });
          return (
            <View key={c.slug} style={styles.card}>
              <Pressable onPress={open} accessibilityLabel={c.title}>
                <Image source={photos[c.slug]} style={styles.photo} contentFit="cover" />
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{c.title}</Text>
                <Text style={styles.text}>{c.text}</Text>
                <View style={{ flex: 1 }} />
                <Pressable style={styles.cta} onPress={open} accessibilityRole="button" accessibilityLabel={`${c.cta}: ${c.title}`}>
                  <Text style={styles.ctaText}>{c.cta}</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>
      <Button title="Track your mood today" variant="soft" style={{ marginTop: 20 }} onPress={() => router.push('/mental/mood')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.semibold, fontSize: 22, color: '#16363D', marginTop: 4 },
  sub: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: '#61777D', marginTop: 8, marginBottom: 16, paddingRight: 30 },
  card: { flexDirection: 'row', gap: 14, backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: '#DDE7E8', padding: 11 },
  photo: { width: 104, height: 120, borderRadius: 10 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 15, color: '#16363D', marginTop: 1 },
  text: { fontFamily: fonts.regular, fontSize: 11.5, lineHeight: 17, color: '#61777D', marginTop: 6 },
  cta: { width: 112, height: 36, borderRadius: 10, backgroundColor: '#E8F4F5', alignItems: 'center', justifyContent: 'center', marginBottom: 1 },
  ctaText: { fontFamily: fonts.semibold, fontSize: 11.5, color: '#16363D' },
});
