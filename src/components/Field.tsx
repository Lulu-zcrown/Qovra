import { Ionicons } from '@expo/vector-icons';
import { ComponentRef, forwardRef, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';

import { colors, fonts, radius } from '@/theme/tokens';
import { Text } from './Text';

type IconName = keyof typeof Ionicons.glyphMap;

export const Field = forwardRef<
  ComponentRef<typeof TextInput>,
  TextInputProps & {
    label?: string;
    icon?: IconName;
    secure?: boolean;
    error?: string;
    containerStyle?: StyleProp<ViewStyle>;
    left?: React.ReactNode;
  }
>(function Field({ label, icon, secure, error, containerStyle, left, style, multiline, ...rest }, ref) {
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  return (
    <View style={[{ gap: 8 }, containerStyle]}>
      {label ? <Text variant="label">{label}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {left}
        <View
          style={[
            styles.box,
            multiline && styles.multiline,
            focused && styles.focused,
            !!error && styles.errored,
          ]}>
          {icon ? <Ionicons name={icon} size={16} color={colors.textMuted} /> : null}
          <TextInput
            ref={ref}
            placeholderTextColor={colors.textSubtle}
            secureTextEntry={secure && hidden}
            onFocus={(e) => {
              setFocused(true);
              rest.onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              rest.onBlur?.(e);
            }}
            multiline={multiline}
            style={[styles.input, multiline && { textAlignVertical: 'top', paddingTop: 14 }, style]}
            accessibilityLabel={label}
            {...rest}
          />
          {secure ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
              onPress={() => setHidden((h) => !h)}
              hitSlop={10}>
              <Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={16} color={colors.textSubtle} />
            </Pressable>
          ) : null}
        </View>
      </View>
      {error ? (
        <Text variant="small" color={colors.danger}>
          {error}
        </Text>
      ) : null}
    </View>
  );
});

/** Row of single-character boxes used for the OTP and PIN screens. */
export function CodeInput({
  length = 4,
  value,
  onChange,
  secure,
  autoFocus,
  label,
}: {
  length?: number;
  value: string;
  onChange: (v: string) => void;
  secure?: boolean;
  autoFocus?: boolean;
  label?: string;
}) {
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const digits = Array.from({ length }, (_, i) => value[i] ?? '');
  return (
    <Pressable onPress={() => ref.current?.focus()} accessibilityLabel={label ?? 'Code'} style={{ gap: 12 }}>
      {label ? <Text variant="label">{label}</Text> : null}
      <View style={styles.codeRow}>
        {digits.map((d, i) => {
          const active = focused && (i === value.length || (i === length - 1 && value.length === length));
          return (
            <View key={i} style={[styles.codeBox, active && styles.codeActive]}>
              <Text style={styles.codeText}>{d ? (secure ? '•' : d) : secure ? '*' : ''}</Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, length))}
        keyboardType="number-pad"
        maxLength={length}
        autoFocus={autoFocus}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.hidden}
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    flex: 1,
    minHeight: 56,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  multiline: { minHeight: 110, alignItems: 'flex-start' },
  focused: { borderColor: colors.accent },
  errored: { borderColor: colors.danger },
  input: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 14,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  codeRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 14 },
  codeBox: {
    flex: 1,
    height: 72,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeActive: { borderColor: colors.accent, borderWidth: 2 },
  codeText: { fontFamily: fonts.medium, fontSize: 24, color: colors.text },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
});
