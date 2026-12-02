import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Stars } from '@/components/DoctorCard';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { doctors } from '@/data/catalog';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/theme/tokens';

// Matches the "SELECT A PROVIDER" frame: tall doctor photo, name with online dot, rating, call and chat buttons.
export default function SelectProvider() {
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const { profile, updateProfile } = useStore();
  const list = focus ? [...doctors].sort((a) => (a.id === focus ? -1 : 0)) : doctors;

  const choose = async (d: (typeof doctors)[number]) => {
    if (profile?.provider?.doctorId !== d.id) {
      await updateProfile({ provider: { name: d.name, specialty: d.specialty, phone: d.phone, location: d.location, email: d.email, doctorId: d.id } });
    }
    router.push({ pathname: '/telehealth/book', params: { doctor: d.id } });
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
          style={styles.back}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Ionicons name="chevron-back" size={16} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>Select a Provider</Text>
      </View>
      <View>
        {list.map((d, i) => {
          const mine = profile?.provider?.doctorId === d.id;
          return (
            <View key={d.id}>
              {i > 0 ? <View style={styles.sep} /> : null}
              <View>
                <LinearGradient
                  colors={['#E9EEF0', '#FFFFFF']}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={[styles.card, (mine || focus === d.id) && { borderColor: colors.accent }]}
                >
                  <Pressable onPress={() => choose(d)} accessibilityLabel={`Choose ${d.name}`}>
                    <Image source={d.photo} style={styles.photo} contentFit="cover" contentPosition="top" />
                  </Pressable>
                  <View style={styles.info}>
                    <Pressable
                      onPress={() => choose(d)}
                      accessibilityRole="button"
                      accessibilityLabel={`Choose ${d.name}${mine ? ', your provider' : ''}`}
                      style={{ gap: 6 }}
                    >
                      <View style={styles.nameRow}>
                        <Text style={styles.name}>{d.name}</Text>
                        {d.online ? <View style={styles.dot} /> : null}
                      </View>
                      <Text style={styles.spec}>
                        {d.specialty}, {d.years} Y.E
                      </Text>
                      <Stars rating={d.rating} reviews={d.reviews} />
                      {mine ? <Text style={styles.mine}>Your provider</Text> : null}
                    </Pressable>
                    <View style={styles.actions}>
                      <Pressable
                        style={styles.icon}
                        onPress={() => router.push({ pathname: '/telehealth/call', params: { doctor: d.id } })}
                        accessibilityLabel={`Call ${d.name}`}
                      >
                        <Ionicons name="call" size={16} color={colors.accent} />
                      </Pressable>
                      <Pressable
                        style={styles.icon}
                        onPress={() => router.push({ pathname: '/telehealth/chat', params: { doctor: d.id } })}
                        accessibilityLabel={`Message ${d.name}`}
                      >
                        <Ionicons name="chatbox-ellipses" size={16} color={colors.accent} />
                      </Pressable>
                    </View>
                  </View>
                </LinearGradient>
              </View>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginTop: 24, marginBottom: 24 },
  back: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: '#DDE7E8', alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 22, color: colors.text, marginLeft: 22 },
  sep: { height: 1, backgroundColor: '#DDE7E8', marginVertical: 8 },
  card: { flexDirection: 'row', height: 156, borderRadius: 14, borderWidth: 1, borderColor: '#DDE7E8', overflow: 'hidden' },
  photo: { width: 120, height: 156, marginTop: 6 },
  info: { flex: 1, paddingTop: 18, paddingLeft: 10, gap: 6 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#65A30D' },
  spec: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
  mine: { fontFamily: fonts.semibold, fontSize: 11, color: colors.accent },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  icon: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#E2F1F3', alignItems: 'center', justifyContent: 'center' },
});
