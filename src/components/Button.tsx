import { ActivityIndicator, Pressable, StyleProp, StyleSheet, ViewStyle } from 'react-native';

import { colors, radius, type } from '@/theme/tokens';
import { Text } from './Text';

type Variant = 'primary' | 'outline' | 'ghost' | 'danger' | 'soft';

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  style,
  compact,
  accessibilityLabel,
}: {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
  accessibilityLabel?: string;
}) {
  const v = variants[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!disabled || !!loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        v.container,
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={v.text.color} />
      ) : (
        <Text style={[type.button, compact && styles.compactText, v.text]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function TextLink({
  title,
  onPress,
  color = colors.accent,
  center = true,
}: {
  title: string;
  onPress?: () => void;
  color?: string;
  center?: boolean;
}) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={8}>
      <Text variant="label" color={color} center={center}>
        {title}
      </Text>
    </Pressable>
  );
}

const variants: Record<Variant, { container: ViewStyle; text: { color: string } }> = {
  primary: { container: { backgroundColor: colors.primary }, text: { color: colors.white } },
  outline: {
    container: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary },
    text: { color: colors.text },
  },
  ghost: { container: { backgroundColor: 'transparent' }, text: { color: colors.text } },
  danger: {
    container: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.danger },
    text: { color: colors.danger },
  },
  soft: { container: { backgroundColor: colors.primarySoft }, text: { color: colors.primary } },
};

const styles = StyleSheet.create({
  base: {
    height: 56,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  compact: { height: 40, borderRadius: radius.md, paddingHorizontal: 16 },
  compactText: { fontSize: 14, lineHeight: 20 },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.85 },
});
