import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Avatar } from '@/components/AvatarGrid';
import { Button, TextLink } from '@/components/Button';
import { Field } from '@/components/Field';
import { Header, Screen } from '@/components/Screen';
import { InfoSheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { useStore } from '@/lib/store';
import { colors } from '@/theme/tokens';

export default function EditProfile() {
  const { profile, updateProfile } = useStore();
  const [name, setName] = useState(profile?.name ?? '');
  const [email, setEmail] = useState(profile?.email ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [address, setAddress] = useState(profile?.address ?? '');
  const [saved, setSaved] = useState(false);
  if (!profile) return null;

  return (
    <Screen
      footer={
        <View style={{ gap: 12 }}>
          <Button
            title="Save changes"
            onPress={async () => {
              await updateProfile({
                name: name.trim() || profile.alias,
                email: email.trim() || undefined,
                phone: phone.trim() || undefined,
                address: address.trim() || undefined,
              });
              setSaved(true);
            }}
          />
          <TextLink title="Cancel" color={colors.textMuted} onPress={() => router.back()} />
        </View>
      }>
      <Header title="Edit profile" />
      <View style={{ alignItems: 'center', gap: 12, marginBottom: 28 }}>
        <Pressable onPress={() => router.push({ pathname: '/onboarding/avatar', params: { edit: '1' } })} accessibilityLabel="Change photo">
          <Avatar index={Math.max(0, profile.avatar)} size={80} />
        </Pressable>
        <TextLink title="Change photo" onPress={() => router.push({ pathname: '/onboarding/avatar', params: { edit: '1' } })} />
      </View>
      <View style={{ gap: 20 }}>
        <Field label={profile.anonymous ? 'Nickname' : 'Name'} value={name} onChangeText={setName} placeholder={profile.alias} />
        {!profile.anonymous ? (
          <Field label="Email address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        ) : null}
        <Field label="Phone number (optional)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <Field label="Delivery address (optional)" value={address} onChangeText={setAddress} placeholder="12 Admiralty Way, Lekki, Lagos" />
        <Text variant="small">
          Only you and your care team can see these details. Community members only see your ID ({profile.alias}).
        </Text>
      </View>
      <InfoSheet
        visible={saved}
        onClose={() => setSaved(false)}
        title="Profile updated"
        body="Your details are saved."
        onAction={() => {
          setSaved(false);
          router.back();
        }}
      />
    </Screen>
  );
}
