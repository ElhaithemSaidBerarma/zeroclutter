import { Link, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { ScreenPlaceholder } from '@/components/ScreenPlaceholder';
import { Text } from '@/components/Text';

// Temporary links to every route so they can be checked on the phone (task 0.5).
// Windows typegen bug in Expo: folder index routes are typed as '/onboarding/index' (it strips
// '/index' before converting '\' to '/'), but the real URL is '/onboarding'. Hence the cast.
const ONBOARDING = '/onboarding' as Href;

const DEV_LINKS = [
  [ONBOARDING, 'screens.onboarding'],
  ['/permission', 'screens.permission'],
  [{ pathname: '/swipe/[deckId]', params: { deckId: 'all' } }, 'screens.swipe'],
  ['/success', 'screens.success'],
  ['/stats', 'screens.stats'],
  ['/paywall', 'screens.paywall'],
  ['/settings', 'screens.settings'],
  ['/dev/theme', 'dev.openThemeScreen'],
] as const satisfies readonly (readonly [Href, string])[];

export default function HomeScreen() {
  const { t } = useTranslation();
  return (
    <ScreenPlaceholder title={t('tabs.home')}>
      <View className="gap-gutter-sm">
        <Text className="font-label text-label-sm uppercase text-on-surface-variant">{t('dev.routes')}</Text>
        {DEV_LINKS.map(([href, label]) => (
          <Link key={label} href={href} asChild>
            <Pressable className="min-h-[48px] justify-center rounded-xl border border-outline-variant bg-surface px-gutter-lg">
              <Text className="font-title text-title-md text-on-surface">{t(label)}</Text>
            </Pressable>
          </Link>
        ))}
      </View>
    </ScreenPlaceholder>
  );
}
