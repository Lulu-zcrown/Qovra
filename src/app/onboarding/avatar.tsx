import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AvatarGrid } from '@/components/AvatarGrid';
import { Button } from '@/components/Button';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { useStore } from '@/lib/store';

/** Also used from the profile screen to change the avatar (?edit=1). */
export default function ChooseAvatar() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const { profile, updateProfile, signOut } = useStore();
  const [value, setValue] = useState(Math.max(0, profile?.avatar ?? 0));

  return (
    <Screen
      footer={
        <Button
          title={edit ? 'Save' : 'Next'}
          onPress={async () => {
            await updateProfile({ avatar: value });
            if (edit) router.back();
            else router.replace('/');
          }}
        />
      }>
      <Header
        onBack={
          edit || router.canGoBack()
            ? undefined
            : async () => {
                await signOut();
                router.replace('/welcome');
              }
        }
      />
      <View style={{ gap: 8, marginTop: 24, marginBottom: 40 }}>
        <Text variant="title" style={{ fontSize: 24 }}>Choose your Avatar</Text>
        <Text variant="body">This will represent your picture on your profile</Text>
      </View>
      <AvatarGrid value={value} onChange={setValue} />
    </Screen>
  );
}
