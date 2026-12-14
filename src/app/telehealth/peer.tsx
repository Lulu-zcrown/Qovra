import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { Alert, View } from 'react-native';

import { Bubble, ChatView } from '@/components/ChatView';
import { supportGroups } from '@/data/catalog';
import { uuid } from '@/lib/secure';
import { useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme/tokens';

const group = supportGroups[0];

function seed(): Bubble[] {
  const base = new Date();
  base.setHours(9, 0, 0, 0);
  const at = (m: number) => new Date(base.getTime() + m * 60_000).toISOString();
  return [
    { id: 's1', mine: false, author: 'ID 011', text: 'Hello, Everyone', at: at(0) },
    { id: 's2', mine: false, author: 'ID 012', text: 'Hello, How are you?', at: at(3) },
    { id: 's3', mine: false, author: 'Lilian', text: 'Hello 👋 Glad to see new faces here.', at: at(9) },
  ];
}

type PeerRow = { id: string; user_id: string; alias: string; text: string; created_at: string };

/**
 * Peer support group chat. People only appear by their anonymous ID.
 * With Supabase, messages are shared through the peer_messages table in real time.
 */
export default function PeerSupport() {
  const { profile, session, messages, upsert } = useStore();
  const [remote, setRemote] = useState<PeerRow[]>([]);
  const alias = profile?.anonymous || profile?.answers.communityAnonymous?.startsWith('Yes') !== false ? profile?.alias ?? 'Me' : profile?.name ?? 'Me';

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase
      .from('peer_messages')
      .select('*')
      .eq('group_id', group.id)
      // The newest 200, then turned round so the oldest of them is at the top.
      .order('created_at', { ascending: false })
      .limit(200)
      .then(({ data }) => {
        if (!active || !data) return;
        const loaded = (data as PeerRow[]).reverse();
        setRemote((r) => [...loaded, ...r.filter((x) => !loaded.some((y) => y.id === x.id))]);
      });
    const channel = supabase
      .channel(`peer-${group.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'peer_messages', filter: `group_id=eq.${group.id}` }, (payload) => {
        setRemote((r) => (r.some((x) => x.id === (payload.new as PeerRow).id) ? r : [...r, payload.new as PeerRow]));
      })
      .subscribe();
    return () => {
      active = false;
      supabase?.removeChannel(channel);
    };
  }, []);

  const bubbles: Bubble[] = supabase
    ? remote.map((r) => ({ id: r.id, mine: r.user_id === session?.userId, author: r.alias, text: r.text, at: r.created_at }))
    : [
        ...seed(),
        ...messages
          .filter((m) => m.thread === group.id)
          .map((m) => ({ id: m.id, mine: m.author === 'me', author: m.author, text: m.text, at: m.at })),
      ].sort((a, b) => a.at.localeCompare(b.at));

  const send = async (text: string) => {
    if (supabase && session) {
      const row = { id: uuid(), group_id: group.id, user_id: session.userId, alias, text };
      setRemote((r) => [...r, { ...row, created_at: new Date().toISOString() }]);
      const { error } = await supabase.from('peer_messages').insert(row);
      if (error) {
        setRemote((r) => r.filter((x) => x.id !== row.id));
        Alert.alert('Message not sent', 'Check your connection and try again.');
        return false;
      }
      return;
    }
    await upsert('messages', { id: uuid(), thread: group.id, author: 'me', text, at: new Date().toISOString() });
  };

  return (
    <ChatView
      title={group.name}
      subtitle={`${group.members.join(', ')}, You`}
      avatar={<Image source={require('@/assets/images/design/peer-group.jpg')} style={{ width: 32, height: 32, borderRadius: 16 }} />}
      right={
        <View style={{ flexDirection: 'row', gap: 18 }}>
          <Ionicons name="videocam-outline" size={22} color={colors.text} accessibilityLabel="Group video call (coming soon)" />
          <Ionicons name="call-outline" size={20} color={colors.text} accessibilityLabel="Group call (coming soon)" />
        </View>
      }
      group
      messages={bubbles}
      onSend={send}
      placeholder="Message the group…"
    />
  );
}
