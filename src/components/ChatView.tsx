import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ComponentRef, ReactNode, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dayKey, timeOf } from '@/lib/dates';
import { colors, fonts, radius, shadow } from '@/theme/tokens';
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
}: {
  title: string;
  subtitle?: string;
  avatar?: ReactNode;
  messages: Bubble[];
  onSend: (text: string) => void;
  placeholder: string;
  right?: ReactNode;
  notice?: string;
  typing?: string;
}) {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    const t = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [messages.length, typing]);

  const send = () => {
    const v = text.trim();
    if (!v) return;
    onSend(v);
    setText('');
  };

  let lastDay = '';
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/telehealth'))} accessibilityLabel="Back" hitSlop={10} style={styles.back}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        {avatar}
        <View style={{ flex: 1 }}>
          <Text variant="label" numberOfLines={1}>{title}</Text>
          {subtitle ? <Text variant="small" color={colors.success} numberOfLines={1}>{subtitle}</Text> : null}
        </View>
        {right}
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, gap: 10 }} keyboardShouldPersistTaps="handled">
        {notice ? (
          <View style={styles.notice}>
            <Ionicons name="lock-closed" size={12} color={colors.primary} />
            <Text variant="small" color={colors.primary} style={{ flex: 1 }}>{notice}</Text>
          </View>
        ) : null}
        {messages.map((m) => {
          const d = new Date(m.at);
          const k = dayKey(d);
          const showDay = k !== lastDay;
          lastDay = k;
          return (
            <View key={m.id}>
              {showDay ? (
                <Text variant="smallStrong" center color={colors.textMuted} style={{ marginVertical: 8 }}>
                  {k === dayKey(new Date()) ? 'Today' : d.toDateString()}
                </Text>
              ) : null}
              <View style={[styles.bubbleWrap, m.mine ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }]}>
                {!m.mine && m.author ? <Text variant="smallStrong" color={colors.accent} style={{ marginBottom: 2, marginLeft: 4 }}>{m.author}</Text> : null}
                <View style={[styles.bubble, m.mine ? styles.mine : styles.theirs]}>
                  <Text variant="bodyStrong" color={m.mine ? colors.white : colors.text}>{m.text}</Text>
                </View>
                <Text style={styles.time}>{timeOf(d)}</Text>
              </View>
            </View>
          );
        })}
        {typing ? <Text variant="small" style={{ marginLeft: 4 }}>{typing} is typing…</Text> : null}
      </ScrollView>
      <View style={[styles.inputBar, { paddingBottom: insets.bottom + 10 }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={placeholder}
          placeholderTextColor={colors.textSubtle}
          style={styles.input}
          multiline
          accessibilityLabel={placeholder}
        />
        <Pressable onPress={send} style={[styles.send, !text.trim() && { opacity: 0.5 }]} accessibilityLabel="Send message" disabled={!text.trim()}>
          <Ionicons name="send" size={18} color={colors.white} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 12, backgroundColor: colors.surface, ...shadow.card },
  back: { width: 32, height: 44, justifyContent: 'center' },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primarySoft, padding: 10, borderRadius: radius.md },
  bubbleWrap: { gap: 2 },
  bubble: { maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
  mine: { backgroundColor: colors.accent, borderBottomRightRadius: 4 },
  theirs: { backgroundColor: colors.surface, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.border },
  time: { fontSize: 10, color: colors.textSubtle, marginHorizontal: 6 },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 16, paddingTop: 10, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 22, backgroundColor: colors.background, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, fontFamily: fonts.medium, fontSize: 14, color: colors.text, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
