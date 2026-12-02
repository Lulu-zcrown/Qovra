import { router } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { colors } from '@/theme/tokens';

export default function MeditationComplete() {
  return (
    <Screen
      scroll={false}
      contentStyle={{ justifyContent: 'center', alignItems: 'center' }}
      footer={
        <View style={{ gap: 12 }}>
          <Button title="Check in with my mood" onPress={() => router.replace('/mental/mood')} />
          <Button title="Back to resources" variant="outline" onPress={() => router.replace('/mental')} />
        </View>
      }>
      <View style={{ width: 140, height: 140, borderRadius: 70, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 60 }}>🌿</Text>
      </View>
      <Text variant="title" center style={{ marginTop: 28 }}>A little pause, just for you</Text>
      <Text variant="body" center style={{ marginTop: 10 }}>Your breathing session is complete. Notice how you feel now.</Text>
    </Screen>
  );
}
