import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { dayKey, formatTime, monthTitle, pad } from '@/lib/dates';
import { colors, radius } from '@/theme/tokens';
import { Button } from './Button';
import { Sheet } from './Sheet';
import { Text } from './Text';

/** Time box + AM/PM toggle, as in the design's "Time Picker" / "AM/PM Picker". Value is "HH:mm". */
export function TimeField({ value, onChange, label }: { value: string; onChange: (v: string) => void; label?: string }) {
  const [open, setOpen] = useState(false);
  const [h, m] = value.split(':').map(Number);
  const pm = h >= 12;
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  const [draftH, setDraftH] = useState(hour12);
  const [draftM, setDraftM] = useState(m);

  const commit = (hh12: number, mm: number, isPm: boolean) => {
    const h24 = (hh12 % 12) + (isPm ? 12 : 0);
    onChange(`${pad(h24)}:${pad(mm)}`);
  };

  return (
    <View style={styles.timeRow}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label ?? 'Time'} ${formatTime(value)}`}
        onPress={() => {
          setDraftH(hour12);
          setDraftM(m);
          setOpen(true);
        }}
        style={styles.timeBox}>
        <Text variant="heading" style={{ fontSize: 17 }}>{`${hour12}:${pad(m)}`}</Text>
      </Pressable>
      <View style={styles.ampm}>
        {(['AM', 'PM'] as const).map((p) => {
          const active = (p === 'PM') === pm;
          return (
            <Pressable
              key={p}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              onPress={() => commit(hour12, m, p === 'PM')}
              style={[styles.ampmItem, active && styles.ampmActive]}>
              <Text variant="label" color={active ? colors.text : colors.textMuted}>{p}</Text>
            </Pressable>
          );
        })}
      </View>
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <Text variant="heading" style={{ marginBottom: 12 }}>Hour</Text>
        <View style={styles.grid}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((x) => (
            <Chip key={x} label={String(x)} active={x === draftH} onPress={() => setDraftH(x)} />
          ))}
        </View>
        <Text variant="heading" style={{ marginVertical: 12 }}>Minute</Text>
        <View style={styles.grid}>
          {Array.from({ length: 12 }, (_, i) => i * 5).map((x) => (
            <Chip key={x} label={pad(x)} active={x === draftM} onPress={() => setDraftM(x)} />
          ))}
        </View>
        <Button
          title={`Set ${draftH}:${pad(draftM)} ${pm ? 'PM' : 'AM'}`}
          style={{ marginTop: 20 }}
          onPress={() => {
            commit(draftH, draftM, pm);
            setOpen(false);
          }}
        />
      </Sheet>
    </View>
  );
}

export function Chip({ label, active, onPress, wide }: { label: string; active?: boolean; onPress?: () => void; wide?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={[styles.chip, wide && { width: 'auto', paddingHorizontal: 16 }, active && styles.chipActive]}>
      <Text variant="label" color={active ? colors.white : colors.text}>{label}</Text>
    </Pressable>
  );
}

const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** Month calendar, as in the design's "Modal Date Picker". */
export function Calendar({
  value,
  onChange,
  minDate,
}: {
  value: Date;
  onChange: (d: Date) => void;
  minDate?: Date;
}) {
  const [month, setMonth] = useState(new Date(value.getFullYear(), value.getMonth(), 1));
  const first = month.getDay();
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: first }, () => null),
    ...Array.from({ length: days }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];
  const min = minDate ? dayKey(minDate) : null;
  const shift = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));

  return (
    <View style={styles.calendar}>
      <View style={styles.calHeader}>
        <Text variant="label">{monthTitle(month)}</Text>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <Pressable onPress={() => shift(-1)} accessibilityLabel="Previous month" hitSlop={8}>
            <Ionicons name="chevron-back" size={20} color={colors.accent} />
          </Pressable>
          <Pressable onPress={() => shift(1)} accessibilityLabel="Next month" hitSlop={8}>
            <Ionicons name="chevron-forward" size={20} color={colors.accent} />
          </Pressable>
        </View>
      </View>
      <View style={styles.calGrid}>
        {WEEK.map((w, i) => (
          <View key={`w${i}`} style={styles.calCell}>
            <Text variant="smallStrong" color={colors.textSubtle}>{w}</Text>
          </View>
        ))}
        {cells.map((d, i) => {
          if (!d) return <View key={`e${i}`} style={styles.calCell} />;
          const k = dayKey(d);
          const disabled = !!min && k < min;
          const selected = k === dayKey(value);
          return (
            <Pressable
              key={k}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityState={{ selected, disabled }}
              accessibilityLabel={d.toDateString()}
              onPress={() => onChange(d)}
              style={styles.calCell}>
              <View style={[styles.dayDot, selected && styles.daySelected]}>
                <Text
                  variant="bodyStrong"
                  color={selected ? colors.white : disabled ? colors.border : k === dayKey(new Date()) ? colors.accent : colors.text}>
                  {d.getDate()}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  timeRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  timeBox: {
    height: 40,
    minWidth: 80,
    borderRadius: 8,
    backgroundColor: '#EEF1F2',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  ampm: { flexDirection: 'row', backgroundColor: '#EEF1F2', borderRadius: 8, padding: 2 },
  ampmItem: { width: 48, height: 36, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  ampmActive: { backgroundColor: colors.surface },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    width: 52,
    height: 40,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  calendar: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: 16, borderWidth: 1, borderColor: colors.border },
  calHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' },
  dayDot: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  daySelected: { backgroundColor: colors.accent },
});
