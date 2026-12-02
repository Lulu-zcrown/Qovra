import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { ChatView } from '@/components/ChatView';
import { doctors } from '@/data/catalog';
import { uuid } from '@/lib/secure';
import { useStore } from '@/lib/store';
import { colors } from '@/theme/tokens';

const REPLIES = [
  'Thanks for your message. We can review this together at your appointment.',
  'That’s a good question. Keep taking your medication as prescribed, and let’s discuss it at your next visit.',
  'I’ve noted this. If anything feels urgent, please visit your nearest clinic.',
];

export default function ConfidentialMessaging() {
  const params = useLocalSearchParams<{ doctor?: string }>();
  const { messages, upsert, profile, backend } = useStore();
  const doctor = doctors.find((d) => d.id === (params.doctor ?? profile?.provider?.doctorId)) ?? doctors.find((d) => d.id === 'dr-max')!;
  const thread = messages.filter((m) => m.thread === doctor.id).sort((a, b) => a.at.localeCompare(b.at));
  const [typing, setTyping] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const send = async (text: string) => {
    await upsert('messages', { id: uuid(), thread: doctor.id, author: 'me', text, at: new Date().toISOString() });
    if (backend) return; // replies come from the provider's side
    setTyping(true);
    timer.current = setTimeout(async () => {
      setTyping(false);
      const mine = thread.filter((m) => m.author === 'me').length;
      await upsert('messages', { id: uuid(), thread: doctor.id, author: doctor.name, text: REPLIES[mine % REPLIES.length], at: new Date().toISOString() });
    }, 1800);
  };

  return (
    <ChatView
      title={doctor.name}
      subtitle={doctor.online ? 'Online' : 'Usually replies within a day'}
      avatar={<Image source={doctor.photo} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft }} />}
      right={
        <View style={{ flexDirection: 'row', gap: 18 }}>
          <Pressable onPress={() => router.push({ pathname: '/telehealth/call', params: { doctor: doctor.id } })} accessibilityLabel={`Video call ${doctor.name}`} hitSlop={8}>
            <Ionicons name="videocam-outline" size={22} color={colors.text} />
          </Pressable>
          <Pressable onPress={() => router.push({ pathname: '/telehealth/call', params: { doctor: doctor.id, audio: '1' } })} accessibilityLabel={`Call ${doctor.name}`} hitSlop={8}>
            <Ionicons name="call-outline" size={20} color={colors.text} />
          </Pressable>
        </View>
      }
      messages={thread.map((m) => ({ id: m.id, mine: m.author === 'me', author: m.author === 'me' ? undefined : doctor.name, text: m.text, at: m.at }))}
      onSend={send}
      placeholder="Type a private message…"
      typing={typing ? doctor.name : undefined}
    />
  );
}
