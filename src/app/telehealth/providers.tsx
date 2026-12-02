import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Badge, Card } from '@/components/Card';
import { Stars } from '@/components/DoctorCard';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { doctors } from '@/data/catalog';
import { useStore } from '@/lib/store';
import { colors } from '@/theme/tokens';

export default function SelectProvider() {
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const { profile, updateProfile } = useStore();
  const list = focus ? [...doctors].sort((a) => (a.id === focus ? -1 : 0)) : doctors;

  return (
    <Screen>
      <Header title="Select a Provider" />
      <View style={{ gap: 14 }}>
        {list.map((d) => {
          const mine = profile?.provider?.doctorId === d.id;
          return (
            <Card key={d.id} style={[{ gap: 12 }, (focus === d.id || mine) && { borderColor: colors.accent }]}>
              <View style={styles.row}>
                <Image source={d.photo} style={styles.photo} contentFit="cover" />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.row}>
                    <Text variant="heading" style={{ flex: 1 }}>{d.name}</Text>
                    {mine ? <Badge label="Your provider" tone="success" /> : d.online ? <Badge label="Online" tone="success" /> : null}
                  </View>
                  <Text variant="small">{d.specialty}, {d.years} Y.E</Text>
                  <Stars rating={d.rating} reviews={d.reviews} />
                  <Text variant="small"><Ionicons name="location-outline" size={11} /> {d.location}</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button title="Message" variant="outline" compact style={{ flex: 1 }} onPress={() => router.push({ pathname: '/telehealth/chat', params: { doctor: d.id } })} />
                <Button
                  title={mine ? 'Book' : 'Choose'}
                  compact
                  style={{ flex: 1 }}
                  onPress={async () => {
                    if (!mine) {
                      await updateProfile({
                        provider: { name: d.name, specialty: d.specialty, phone: d.phone, location: d.location, email: d.email, doctorId: d.id },
                      });
                    }
                    router.push({ pathname: '/telehealth/book', params: { doctor: d.id } });
                  }}
                />
              </View>
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  photo: { width: 64, height: 80, borderRadius: 12, backgroundColor: colors.primarySoft },
});
