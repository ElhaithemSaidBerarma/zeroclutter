import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { binCount } from '@/db/queries/decks';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

// Route name → icon and label, in the order of the Original design's 5-tab bar.
const TABS: Record<string, { icon: IconName; label: 'tabs.home' | 'tabs.decks' | 'tabs.map' | 'tabs.garden' | 'tabs.bin' }> = {
  index: { icon: 'home', label: 'tabs.home' },
  decks: { icon: 'layers', label: 'tabs.decks' },
  map: { icon: 'grid_view', label: 'tabs.map' },
  garden: { icon: 'park', label: 'tabs.garden' },
  bin: { icon: 'delete', label: 'tabs.bin' },
};

/** Ported from the <nav> in design/theme-1-original/.../garden_streak/code.html. */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  // Read on each tab change: cheap COUNT(*), and the bin only changes on other screens.
  const bin = binCount();

  return (
    <View
      accessibilityRole="tablist"
      className="flex-row gap-1 border-t border-outline-variant bg-surface px-2 pt-2"
      style={{ paddingBottom: 8 + insets.bottom }}>
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.index === index;
        const color = focused ? 'primary' : 'on-surface-variant';

        const onPress = () => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            onPress={onPress}
            className="relative min-h-12 flex-1 items-center justify-center gap-0.5 rounded-lg">
            <Icon name={tab.icon} color={color} />
            {route.name === 'bin' && bin > 0 && (
              <View className="absolute right-3 top-0 h-5 min-w-5 items-center justify-center rounded-full bg-delete px-1">
                <Text className="font-label text-label-sm text-on-delete">{bin > 999 ? '999+' : bin}</Text>
              </View>
            )}
            <Text
              numberOfLines={1}
              className={`font-label text-label-sm ${focused ? 'text-primary' : 'text-on-surface-variant'}`}>
              {t(tab.label)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
