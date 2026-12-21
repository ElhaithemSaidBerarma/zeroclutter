import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/components/TabBar';
import { ONBOARDING_ROUTE } from '@/constants/routes';
import { isOnboardingDone } from '@/db/queries/settings';

export default function TabsLayout() {
  // First launch: onboarding → permission → here (task 1.1).
  if (!isOnboardingDone()) return <Redirect href={ONBOARDING_ROUTE} />;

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
