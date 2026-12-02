import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { router, Stack, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { StoreProvider, useStore } from '@/lib/store';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

const PUBLIC = new Set(['(auth)', 'index', undefined]);

/** Keeps every screen behind sign-in and the PIN lock, including deep links. */
function useGuard(enabled: boolean) {
  const { session, profile, pinSet, locked } = useStore();
  const segments = useSegments();
  const first = segments[0] as string | undefined;
  useEffect(() => {
    if (!enabled) return;
    if (!session) {
      if (!PUBLIC.has(first)) router.replace('/welcome');
      return;
    }
    if (first === '(auth)' || first === 'onboarding' || first === 'unlock') return;
    if (!profile?.onboarded || !pinSet) {
      if (first !== 'index') router.replace('/');
      return;
    }
    if (locked && first !== 'index') router.replace('/unlock');
  }, [enabled, session, profile?.onboarded, pinSet, locked, first]);
}

function Navigator() {
  const { ready } = useStore();
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });

  useEffect(() => {
    if (ready && fontsLoaded) SplashScreen.hideAsync().catch(() => {});
  }, [ready, fontsLoaded]);
  useGuard(ready && fontsLoaded);

  if (!ready || !fontsLoaded) return null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="unlock" options={{ gestureEnabled: false, animation: 'fade' }} />
      <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
      <Stack.Screen name="telehealth/call" options={{ animation: 'fade', presentation: 'fullScreenModal' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: Platform.OS === 'web' ? '#DDE7E8' : colors.background }}>
      {/* On a computer browser, show the app in a phone-width column instead of stretching it. */}
      <View style={Platform.OS === 'web' ? { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', overflow: 'hidden', backgroundColor: colors.background } : { flex: 1 }}>
        <SafeAreaProvider>
          <StoreProvider>
            <StatusBar style="dark" />
            <Navigator />
          </StoreProvider>
        </SafeAreaProvider>
      </View>
    </GestureHandlerRootView>
  );
}
