import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, space } from '@/theme/tokens';
import { Text } from './Text';

/** Standard page wrapper: safe area, background, optional scroll and sticky footer. */
export function Screen({
  children,
  scroll = true,
  footer,
  style,
  contentStyle,
  background = colors.background,
  padded = true,
  bottomInset = 0,
}: {
  children: ReactNode;
  scroll?: boolean;
  footer?: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  background?: string;
  padded?: boolean;
  /** Extra space at the bottom, e.g. for the floating tab bar. */
  bottomInset?: number;
}) {
  const insets = useSafeAreaInsets();
  const pad = padded ? { paddingHorizontal: space.xl } : null;
  const body = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        { paddingTop: insets.top + 12, paddingBottom: (footer ? 16 : insets.bottom + 24) + bottomInset },
        pad,
        contentStyle,
      ]}>
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1, paddingTop: insets.top + 12, paddingBottom: footer ? 0 : insets.bottom + bottomInset }, pad, contentStyle]}>
      {children}
    </View>
  );
  return (
    <KeyboardAvoidingView
      style={[{ flex: 1, backgroundColor: background }, style]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {body}
      {footer ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }, pad]}>{footer}</View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

/** Back arrow row used across the design, with an optional centred or inline title. */
export function Header({
  title,
  onBack,
  right,
  centered = true,
  backLabel,
}: {
  title?: string;
  onBack?: () => void;
  right?: ReactNode;
  centered?: boolean;
  backLabel?: string;
}) {
  const back = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')));
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={backLabel ?? 'Back'}
        onPress={back}
        hitSlop={10}
        style={styles.backRow}>
        <Ionicons name="arrow-back" size={24} color={colors.text} />
        {backLabel ? (
          <Text variant="bodyStrong" style={{ marginLeft: 6 }}>
            {backLabel}
          </Text>
        ) : null}
      </Pressable>
      {title ? (
        <Text
          variant="heading"
          numberOfLines={1}
          style={centered ? styles.centerTitle : styles.inlineTitle}>
          {title}
        </Text>
      ) : (
        <View style={{ flex: 1 }} />
      )}
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { paddingTop: 12, backgroundColor: 'transparent' },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 44, marginBottom: space.lg },
  backRow: { flexDirection: 'row', alignItems: 'center', minWidth: 44, minHeight: 44 },
  centerTitle: { flex: 1, textAlign: 'center' },
  inlineTitle: { flex: 1, marginLeft: 8 },
  right: { minWidth: 44, alignItems: 'flex-end' },
});
