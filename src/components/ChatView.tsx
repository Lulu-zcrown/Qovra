import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ComponentRef, ReactNode, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dayKey, timeOf } from '@/lib/dates';
import { colors, fonts, radius } from '@/theme/tokens';
import { Text } from './Text';

export type Bubble = { id: string; mine: boolean; author?: string; text: string; at: string };

export function ChatView({
  title,
  subtitle,
  avatar,
  messages,
  onSend,
  placeholder,
  right,
  notice,
  typing,
  group,
}: {
  title: string;
  subtitle?: string;
  avatar?: ReactNode;
  messages: Bubble[];
  /** Return false when the message could not be sent, so the person gets their text back. */
  onSend: (text: string) => unknown;
  placeholder: string;
  right?: ReactNode;
  notice?: string;
  typing?: string;
  /** Group chats show a small avatar and the sender's name inside each bubble, as in the PEER SUPPORT frame. */
  group?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    const t = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [messages.length, typing]);

  const send = async () => {
    const v = text.trim();
    if (!v) return;
    setText('');
    if ((await onSend(v)) === false) setText((now) => now || v);
  };

  let lastDay = '';
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/telehealth'))}
          accessibilityLabel="Back"
          hitSlop={10}
          style={styles.back}
        >
          <Ionicons name="chevron-back" size={16} color={colors.text} />
        </Pressable>
        {avatar}
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right}
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 12, gap: 14 }} keyboardShouldPersistTaps="handled">
        {notice ? (
          <View style={styles.notice}>
            <Ionicons name="lock-closed" size={12} color={colors.primary} />
            <Text variant="small" color={colors.primary} style={{ flex: 1 }}>
              {notice}
            </Text>
          </View>
        ) : null}
        {messages.map((m, i) => {
          const d = new Date(m.at);
          const k = dayKey(d);
          const showDay = k !== lastDay;
          lastDay = k;
          const prev = messages[i - 1];
          const firstOfRun = !prev || prev.mine !== m.mine || prev.author !== m.author;
          return (
            <View key={m.id}>
              {showDay ? (
                <View style={styles.dayChip}>
                  <Text style={styles.dayText}>{k === dayKey(new Date()) ? 'Today' : d.toDateString()}</Text>
                </View>
              ) : null}
              {m.mine ? (
                <View style={{ alignItems: 'flex-end' }}>
                  <View style={[styles.bubble, styles.mine]}>
                    <Text style={styles.mineText}>{m.text}</Text>
                  </View>
                  <Text style={styles.time}>{timeOf(d)}</Text>
                </View>
              ) : group ? (
                <View style={styles.groupRow}>
                  <View style={styles.smallAvatar}>
                    <Ionicons name="person" size={10} color="#94A3B8" />
                  </View>
                  <View style={[styles.bubble, styles.theirs, styles.groupBubble]}>
                    {m.author ? <Text style={styles.author}>{m.author.replace(/^ID ?/, 'ID ')}</Text> : null}
                    <Text style={styles.theirText}>{m.text}</Text>
                  </View>
                </View>
              ) : (
                <View style={{ alignItems: 'flex-start' }}>
                  {firstOfRun && m.author ? (
                    <View style={styles.authorRow}>
                      {avatar}
                      <Text style={styles.authorOut}>{m.author}</Text>
                    </View>
                  ) : null}
                  <View style={[styles.bubble, styles.theirs, { marginLeft: 40 }]}>
                    <Text style={styles.theirText}>{m.text}</Text>
                  </View>
                  <Text style={[styles.time, { marginLeft: 40 }]}>{timeOf(d)}</Text>
                </View>
              )}
            </View>
          );
        })}
        {typing ? (
          <Text variant="small" style={{ marginLeft: 4 }}>
            {typing} is typing…
          </Text>
        ) : null}
      </ScrollView>
      <View style={[styles.inputBar, { paddingBottom: insets.bottom + 14 }]}>
        <Ionicons name="add" size={26} color={colors.textMuted} />
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={placeholder.replace('…', '...')}
          placeholderTextColor={colors.text}
          style={styles.input}
          multiline
          accessibilityLabel={placeholder}
        />
        {text.trim() ? (
          <Pressable onPress={send} style={styles.send} accessibilityLabel="Send message">
            <Ionicons name="send" size={18} color={colors.white} />
          </Pressable>
        ) : (
          <>
            <Ionicons name="camera-outline" size={24} color={colors.textMuted} />
            <Ionicons name="mic" size={24} color={colors.text} />
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingBottom: 12, backgroundColor: colors.background },
  back: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: '#DDE7E8', alignItems: 'center', justifyContent: 'center', marginRight: 4 },
  title: { fontFamily: fonts.semibold, fontSize: 18, color: colors.text },
  subtitle: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted, marginTop: 2 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primarySoft, padding: 10, borderRadius: radius.md },
  dayChip: { alignSelf: 'center', backgroundColor: '#E8EEEF', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, marginVertical: 8 },
  dayText: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted },
  bubble: { maxWidth: '78%', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14 },
  mine: { backgroundColor: colors.primary },
  mineText: { fontFamily: fonts.regular, fontSize: 13, color: colors.white },
  theirs: { backgroundColor: colors.white, borderWidth: 1, borderColor: '#DDE7E8' },
  theirText: { fontFamily: fonts.regular, fontSize: 13, color: colors.text },
  groupRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  groupBubble: { width: 238, paddingVertical: 16 },
  smallAvatar: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' },
  author: { fontFamily: fonts.semibold, fontSize: 12, color: colors.primary, marginBottom: 8 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6, transform: [{ scale: 0.8 }], marginLeft: -4 },
  authorOut: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  time: { fontSize: 10, color: colors.textMuted, marginTop: 6, fontFamily: fonts.regular },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: '#E3EBEC',
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#E3EBEC',
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 12,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.text,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  send: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
