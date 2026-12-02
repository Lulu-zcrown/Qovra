import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BigButton } from '@/components/Flow';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/theme/tokens';

const options = [
  { key: 'Male', image: require('@/assets/images/design/gender-male.png') },
  { key: 'Female', image: require('@/assets/images/design/gender-female.png') },
];

// "Anonymous profile" frame: pick Male or Female, then go on to "Choose avatar".
export default function AnonymousProfile() {
  const { profile, updateProfile } = useStore();
  const [gender, setGender] = useState<string>(profile?.gender === 'Female' ? 'Female' : 'Male');

  return (
    <Screen
      footer={
        <BigButton
          title="Choose your Avatar"
          style={{ marginBottom: 22 }}
          onPress={async () => {
            await updateProfile({ gender, name: profile?.alias ?? 'Anonymous' });
            router.push('/onboarding/avatar');
          }}
        />
      }
    >
      <Text style={styles.title}>Anonymous Profile</Text>
      <Text style={styles.sub}>Please select your gender/ID</Text>
      <View style={styles.row} accessibilityRole="radiogroup">
        {options.map((o) => {
          const on = gender === o.key;
          return (
            <Pressable
              key={o.key}
              onPress={() => setGender(o.key)}
              style={[styles.card, on && styles.cardOn]}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={o.key}
            >
              <Image source={o.image} style={styles.img} contentFit="contain" />
              <Text style={[styles.label, on && { color: '#16363D' }]}>{o.key}</Text>
            </Pressable>
          );
        })}
      </View>
      {profile?.alias ? <Text style={styles.alias}>Your anonymous ID is {profile.alias}. Others will only ever see this ID and your avatar.</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.bold, fontSize: 26, color: '#16363D', marginTop: 70 },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: '#61777D', marginTop: 34, marginBottom: 34 },
  row: { flexDirection: 'row', gap: 16 },
  card: {
    flex: 1,
    height: 188,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DDE7E8',
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardOn: { borderWidth: 2, borderColor: colors.primary, backgroundColor: '#E7F2F3' },
  img: { width: 80, height: 92 },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: '#61777D', marginTop: 22 },
  alias: { fontFamily: fonts.regular, fontSize: 12, color: '#61777D', marginTop: 24, lineHeight: 18 },
});
