import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, shadow } from '@/theme/tokens';

export const TAB_BAR_SPACE = 110;

const icons: Record<string, { label: string; render: (color: string) => React.ReactNode }> = {
  home: { label: 'Home', render: (c) => <Ionicons name="home" size={22} color={c} /> },
  telehealth: { label: 'Telehealth', render: (c) => <Ionicons name="call-outline" size={22} color={c} /> },
  delivery: { label: 'Deliveries', render: (c) => <MaterialCommunityIcons name="truck-outline" size={24} color={c} /> },
  account: { label: 'Account', render: (c) => <Ionicons name="person-outline" size={22} color={c} /> },
};

/** Floating pill navigation bar from the design. */
export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) + 4 }]}>
      <View style={styles.bar} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const meta = icons[route.name];
          if (!meta) return null;
          const focused = state.index === index;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={meta.label}
              accessibilityState={{ selected: focused }}
              onPress={() => {
                if (!focused) navigateToTab(route.key);
              }}
              style={[styles.item, focused && styles.active]}>
              {meta.render(focused ? colors.white : colors.textMuted)}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 40,
    paddingHorizontal: 10,
    paddingVertical: 8,
    width: 270,
    ...shadow.floating,
  },
  item: { width: 56, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  active: { width: 64, backgroundColor: colors.accent },
});
