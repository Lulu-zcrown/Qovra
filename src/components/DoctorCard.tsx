import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Doctor } from '@/data/catalog';
import { colors, radius, shadow } from '@/theme/tokens';
import { Text } from './Text';

export function Stars({ rating, reviews }: { rating: number; reviews: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 1, flexWrap: 'nowrap' }}>
      {Array.from({ length: 5 }, (_, i) => (
        <Ionicons key={i} name="star" size={8} color={i < Math.round(rating) ? '#F5B301' : colors.border} />
      ))}
      <Text style={{ fontSize: 8, color: colors.textMuted, marginLeft: 2 }} numberOfLines={1}>
        {rating.toFixed(1)} ({reviews})
      </Text>
    </View>
  );
}

export function DoctorCard({ doctor }: { doctor: Doctor }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/telehealth/providers', params: { focus: doctor.id } })}
      style={styles.card}
      accessibilityLabel={`${doctor.name}, ${doctor.specialty}`}>
      <Image source={doctor.photo} style={styles.photo} contentFit="cover" />
      <View style={{ flex: 1, gap: 4 }}>
        <Text variant="bodyStrong" style={{ fontSize: 13 }}>{doctor.name}</Text>
        <Text style={{ fontSize: 9, color: colors.textMuted }} numberOfLines={2}>
          {doctor.specialty}, {doctor.years} Y.E
        </Text>
        <Stars rating={doctor.rating} reviews={doctor.reviews} />
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
          <Pressable
            style={styles.iconBtn}
            onPress={() => router.push({ pathname: '/telehealth/call', params: { doctor: doctor.id } })}
            accessibilityLabel={`Call ${doctor.name}`}>
            <Ionicons name="call-outline" size={12} color={colors.primary} />
          </Pressable>
          <Pressable
            style={styles.iconBtn}
            onPress={() => router.push({ pathname: '/telehealth/chat', params: { doctor: doctor.id } })}
            accessibilityLabel={`Message ${doctor.name}`}>
            <Ionicons name="chatbubble-ellipses-outline" size={12} color={colors.mentalText} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 186,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderTopWidth: 2,
    borderTopColor: colors.accent,
    padding: 8,
    flexDirection: 'row',
    gap: 8,
    ...shadow.card,
  },
  photo: { width: 58, height: 85, borderRadius: 8 },
  iconBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
