// Small building blocks shared by the refill, pick up and order screens.
// Sizes follow the REFILL / PICK UP / ORDER DETAILS frames (390pt wide).
import { router } from 'expo-router';
import { ReactNode } from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { colors, fonts } from '@/theme/tokens';
import { Text } from './Text';

const ink = '#16363D';

/** "‹ Back" text link above the page title. */
export function BackLink({ label = 'Back', fallback = '/delivery', onPress }: { label?: string; fallback?: string; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress ?? (() => (router.canGoBack() ? router.back() : router.replace(fallback as never)))}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={10}
      style={{ alignSelf: 'flex-start', marginTop: 8 }}
    >
      <Text style={styles.back}>‹ {label}</Text>
    </Pressable>
  );
}

export function PageTitle({ children, style }: { children: ReactNode; style?: object }) {
  return <Text style={[styles.title, style]}>{children}</Text>;
}

/** White rounded card with a hairline border. */
export function Box({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.box, style]}>{children}</View>;
}

/** Label on one line, value below, as in the summary cards. */
export function Pair({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ marginBottom: 20 }}>
      <Text style={styles.pairText}>{label}</Text>
      <Text style={styles.pairText}>{value}</Text>
    </View>
  );
}

/** Full-width dark teal button used at the bottom of these screens. */
export function BigButton({
  title,
  onPress,
  disabled,
  style,
  upper,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  upper?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.big, disabled && { opacity: 0.45 }, pressed && { opacity: 0.85 }, style]}
    >
      <Text style={[styles.bigText, upper && { fontFamily: fonts.medium, letterSpacing: 1 }]}>{title}</Text>
    </Pressable>
  );
}

/** White bordered button, e.g. YES / NO, Delivery / Pick Up, Exit. */
export function SoftButton({
  title,
  onPress,
  active,
  style,
  textStyle,
}: {
  title: string;
  onPress: () => void;
  active?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: object;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [styles.soft, active && styles.softOn, pressed && { opacity: 0.85 }, style]}
    >
      <Text style={[styles.softText, active && { color: colors.white }, textStyle]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  back: { fontFamily: fonts.medium, fontSize: 12, color: colors.primary },
  title: { fontFamily: fonts.semibold, fontSize: 24, lineHeight: 32, color: ink, marginTop: 10, marginBottom: 46 },
  box: { backgroundColor: colors.white, borderRadius: 22, borderWidth: 1, borderColor: '#DDE7E8' },
  pairText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, letterSpacing: 0.5, color: ink },
  big: { height: 56, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  bigText: { fontFamily: fonts.medium, fontSize: 16, letterSpacing: 0.6, color: colors.white },
  soft: { height: 44, borderRadius: 14, borderWidth: 1, borderColor: '#DDE7E8', backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  softOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  softText: { fontFamily: fonts.regular, fontSize: 13, letterSpacing: 0.4, color: colors.primary },
});
