import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme/tokens';
import { Sheet } from './Sheet';
import { Text } from './Text';

/** Dropdown-style question card that opens a bottom sheet of answers. */
export function Select({
  question,
  options,
  value,
  onChange,
  label,
}: {
  question: string;
  options: string[];
  value?: string;
  onChange: (v: string) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      {label ? <Text variant="label">{label}</Text> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${question}${value ? `, ${value}` : ''}`}
        onPress={() => setOpen(true)}
        style={[styles.box, value ? styles.answered : null]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyStrong">{question}</Text>
          {value ? (
            <Text variant="small" color={colors.accent}>
              {value}
            </Text>
          ) : null}
        </View>
        <Ionicons name="chevron-down" size={18} color={colors.text} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <Text variant="heading" style={{ marginBottom: 16 }}>
          {question}
        </Text>
        <View style={{ gap: 10 }}>
          {options.map((o) => {
            const selected = o === value;
            return (
              <Pressable
                key={o}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => {
                  onChange(o);
                  setOpen(false);
                }}
                style={[styles.option, selected && styles.optionSelected]}>
                <Text variant="bodyStrong" style={{ flex: 1 }}>
                  {o}
                </Text>
                <Ionicons
                  name={selected ? 'radio-button-on' : 'radio-button-off'}
                  size={20}
                  color={selected ? colors.primary : colors.textSubtle}
                />
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: 60,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  answered: { borderColor: colors.accent },
  option: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionSelected: { borderColor: colors.accent, backgroundColor: colors.primaryTint },
});
