import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/components/TabBar';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="decks" />
      <Tabs.Screen name="map" />
      <Tabs.Screen name="garden" />
      <Tabs.Screen name="bin" />
    </Tabs>
  );
}
