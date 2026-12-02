import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { avatars } from '@/data/catalog';
import { colors, radius } from '@/theme/tokens';

const tints = ['#E3F0FB', '#FBE9E7', '#E3F0FB', '#FBE9E7', '#EEF7DC', '#EEF7DC'];

export function AvatarGrid({ value, onChange }: { value: number; onChange: (i: number) => void }) {
  return (
    <View style={styles.card} accessibilityRole="radiogroup">
      {avatars.map((src, i) => (
        <Pressable
          key={i}
          accessibilityRole="radio"
          accessibilityLabel={`Avatar ${i + 1}`}
          accessibilityState={{ selected: value === i }}
          onPress={() => onChange(i)}
          style={styles.cell}>
          <View style={[styles.ring, value === i && styles.ringActive]}>
            <Image source={src} style={[styles.avatar, { backgroundColor: tints[i] }]} contentFit="cover" />
          </View>
        </Pressable>
      ))}
    </View>
  );
}

export function Avatar({ index, size = 48 }: { index: number; size?: number }) {
  const src = avatars[index] ?? avatars[0];
  return (
    <Image
      source={src}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tints[index] ?? colors.primarySoft }}
      contentFit="cover"
      accessibilityLabel="Your avatar"
    />
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 20,
    paddingHorizontal: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 20,
  },
  cell: { width: '33.33%', alignItems: 'center' },
  ring: { padding: 4, borderRadius: 50, borderWidth: 2, borderColor: 'transparent' },
  ringActive: { borderColor: colors.primary },
  avatar: { width: 84, height: 84, borderRadius: 42 },
});
