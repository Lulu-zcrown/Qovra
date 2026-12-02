import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/AvatarGrid';
import { SectionTitle } from '@/components/Card';
import { DoctorCard } from '@/components/DoctorCard';
import { TAB_BAR_SPACE } from '@/components/TabBar';
import { Text } from '@/components/Text';
import { doctors } from '@/data/catalog';
import { useStore } from '@/lib/store';
import { colors, radius, shadow } from '@/theme/tokens';

const categories = [
  { label: 'Medication', bg: colors.medication, fg: colors.medicationText, icon: 'medkit-outline', href: '/medications' },
  { label: 'Mental Health', bg: colors.mental, fg: colors.mentalText, icon: 'happy-outline', href: '/mental' },
  { label: 'Telehealth', bg: colors.telehealth, fg: colors.telehealthText, icon: 'videocam-outline', href: '/telehealth' },
] as const;

export default function Home() {
  const insets = useSafeAreaInsets();
  const { profile, appointments } = useStore();
  const upcoming = appointments.some((a) => a.status === 'booked' && new Date(a.at) > new Date());

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <LinearGradient colors={['#D3F1F7', colors.background]} style={styles.topGlow} />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: TAB_BAR_SPACE + insets.bottom, paddingHorizontal: 18 }}
        showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <Pressable onPress={() => router.push('/account')} accessibilityLabel="Your profile" style={styles.avatarRing}>
            <Avatar index={Math.max(0, profile?.avatar ?? 0)} size={40} />
          </Pressable>
          <Pressable onPress={() => router.push('/notifications')} style={styles.bell} accessibilityLabel="Reminders and notifications">
            <Ionicons name="notifications-outline" size={20} color={colors.text} />
            {upcoming ? <View style={styles.dot} /> : null}
          </Pressable>
        </View>

        <LinearGradient colors={['#0E7EBE', '#0891B2']} start={{ x: 0, y: 0.5 }} end={{ x: 0.6, y: 0.5 }} style={styles.hero}>
          <View style={styles.bubble} />
          <View style={{ flex: 1, gap: 10, zIndex: 1 }}>
            <Text style={styles.heroTitle}>Fast Prioritize Your Own Health</Text>
            <Text variant="small" color="rgba(255,255,255,0.9)">
              Stay updated on your health and treatment news.
            </Text>
            <Pressable onPress={() => router.push('/telehealth')} style={styles.heroBtn} accessibilityRole="button">
              <Text variant="label" color={colors.accent}>
                Click Here
              </Text>
            </Pressable>
          </View>
          <Image
            source={require('@/assets/images/design/home-hero-doctors.png')}
            style={styles.heroArt}
            contentFit="cover"
            contentPosition="bottom right"
            accessibilityLabel="Care team"
          />
        </LinearGradient>

        <View style={{ marginTop: 24 }}>
          <SectionTitle title="Doctors Available" action="See all" onAction={() => router.push('/telehealth/providers')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 8 }}>
            {doctors.filter((d) => d.online).map((d) => (
              <DoctorCard key={d.id} doctor={d} />
            ))}
          </ScrollView>
        </View>

        <View style={{ marginTop: 24 }}>
          <SectionTitle title="Community Forum" />
          <View style={styles.forum}>
            <Image source={require('@/assets/images/design/support-group.png')} style={styles.forumArt} contentFit="contain" accessibilityLabel="People in a support circle" />
            <View style={{ flex: 1, gap: 8 }}>
              <Text variant="heading" style={{ fontSize: 16 }}>Support Groups</Text>
              <Text variant="small">Join support groups for better connection and mental well-being.</Text>
              <Pressable onPress={() => router.push('/telehealth/peer')} style={styles.join} accessibilityRole="button">
                <Text variant="label" color={colors.white}>Join Now</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <View style={{ marginTop: 24 }}>
          <SectionTitle title="Categories" />
          <View style={styles.cats}>
            {categories.map((c) => (
              <Pressable
                key={c.label}
                onPress={() => router.push(c.href)}
                style={[styles.cat, { backgroundColor: c.bg }]}
                accessibilityRole="button"
                accessibilityLabel={c.label}>
                <Ionicons name={c.icon} size={24} color={c.fg} />
                <Text variant="smallStrong" color={c.fg} center>
                  {c.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topGlow: { position: 'absolute', top: 0, left: 0, right: 0, height: 320 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingHorizontal: 4 },
  avatarRing: { borderRadius: 24, borderWidth: 2, borderColor: colors.white, ...shadow.card },
  bell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  dot: { position: 'absolute', top: 9, right: 10, width: 7, height: 7, borderRadius: 4, backgroundColor: colors.danger },
  hero: { borderRadius: 24, padding: 20, minHeight: 190, flexDirection: 'row', overflow: 'hidden', ...shadow.floating },
  bubble: { position: 'absolute', left: -30, top: -30, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.08)' },
  heroTitle: { fontFamily: 'Inter_700Bold', fontSize: 21, lineHeight: 27, color: colors.white },
  heroBtn: { backgroundColor: colors.white, borderRadius: 12, height: 40, paddingHorizontal: 20, alignSelf: 'flex-start', justifyContent: 'center', marginTop: 6 },
  heroArt: { width: 148, height: 187, marginRight: -20, marginBottom: -20, marginLeft: -12, alignSelf: 'flex-end' },
  forum: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...shadow.card,
  },
  forumArt: { width: 140, height: 90 },
  join: { backgroundColor: colors.accent, borderRadius: 12, height: 38, paddingHorizontal: 18, alignSelf: 'flex-start', justifyContent: 'center' },
  cats: { flexDirection: 'row', gap: 10 },
  cat: { flex: 1, borderRadius: radius.xl, paddingVertical: 18, alignItems: 'center', gap: 8 },
});
