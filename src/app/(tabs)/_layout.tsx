import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/components/TabBar';
import { useStore } from '@/lib/store';

export default function TabsLayout() {
  const { session, profile, locked } = useStore();
  if (!session || !profile?.onboarded) return <Redirect href="/" />;
  if (locked) return <Redirect href="/unlock" />;
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="telehealth" />
      <Tabs.Screen name="delivery" />
      <Tabs.Screen name="account" />
    </Tabs>
  );
}
