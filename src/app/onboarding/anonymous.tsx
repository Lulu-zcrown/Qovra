import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AvatarGrid } from '@/components/AvatarGrid';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Header, Screen } from '@/components/Screen';
import { Select } from '@/components/Select';
import { Text } from '@/components/Text';
import { useStore } from '@/lib/store';
import { colors } from '@/theme/tokens';

const genders = ['Female', 'Male', 'Non-binary', 'Prefer to self-describe', 'Prefer not to say'];

export default function AnonymousProfile() {
  const { profile, updateProfile, signOut } = useStore();
  const [gender, setGender] = useState<string>();
  const [avatar, setAvatar] = useState(0);

  return (
    <Screen
      footer={
        <Button
          title="Next"
          disabled={!gender}
          onPress={async () => {
            await updateProfile({ gender, avatar, name: profile?.alias ?? 'Anonymous' });
            router.replace('/');
          }}
        />
      }>
      <Header
        onBack={async () => {
          await signOut();
          router.replace('/welcome');
        }}
      />
      <View style={{ gap: 8, marginTop: 8, marginBottom: 24 }}>
        <Text variant="title" style={{ fontSize: 24 }}>Anonymous Profile</Text>
        <Text variant="body">
          No name or email needed. Others will only ever see your ID and avatar.
        </Text>
      </View>
      <Card style={{ marginBottom: 24, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text variant="small" style={{ flex: 1 }}>Your anonymous ID</Text>
        <Text variant="heading" color={colors.primary}>{profile?.alias}</Text>
      </Card>
      <Select label="Please select your gender/ID" question="Gender / ID" options={genders} value={gender} onChange={setGender} />
      <Text variant="label" style={{ marginTop: 24, marginBottom: 12 }}>
        Choose your Avatar
      </Text>
      <AvatarGrid value={avatar} onChange={setAvatar} />
    </Screen>
  );
}
