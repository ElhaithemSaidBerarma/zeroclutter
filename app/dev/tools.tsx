// Developer tools: every test switch and test screen in one place (owner, 2027-01-01). Opened from Settings
// after five taps on the version.
import { reloadAppAsync } from 'expo';
import { Link, router, type Href } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, ToastAndroid, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { ONBOARDING_ROUTE } from '@/constants/routes';
import { devAgeKeeps } from '@/db/queries/kept';
import { sendTestCrash } from '@/services/crash';
import { devTestNotification } from '@/services/notifications';
import { devSetLeft, setPro } from '@/services/pro';
import { devTestSmart } from '@/services/smartNotify';

const SCREENS = [
  [ONBOARDING_ROUTE, 'screens.onboarding'],
  ['/permission', 'screens.permission'],
  [{ pathname: '/swipe/[deckId]', params: { deckId: 'unsure' } }, 'dev.swipeUnsure'],
  [{ pathname: '/swipe/[deckId]', params: { deckId: 'videos' } }, 'dev.swipeVideos'],
  ['/dev/theme', 'dev.openThemeScreen'],
  ['/dev/swipe-test', 'dev.swipeTest'],
  ['/dev/file-scan', 'dev.fileScan'],
] as const satisfies readonly (readonly [Href, string])[];

const ACTIONS = [
  ['dev.proOn', () => setPro(true)],
  ['dev.proOff', () => setPro(false)],
  ['dev.leave1', () => devSetLeft(1)],
  ['dev.ageKeeps', () => devAgeKeeps(62)],
  ['dev.testNotif', () => void devTestNotification()],
  ['dev.testSmart', () => void devTestSmart()],
  ['dev.testCrash', () => void sendTestCrash()],
  ['dev.restartApp', () => void reloadAppAsync('Dev tools')],
] as const;

const ROW = 'min-h-12 justify-center rounded-xl border border-outline-variant bg-surface px-gutter-lg';

export default function DevToolsScreen() {
  const { t } = useTranslation();
  const [broken, setBroken] = useState(false);
  if (broken) throw new Error('Test error from the developer tools');
  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-gutter-sm px-page-margin pb-8 pt-6">
        <View className="flex-row items-center gap-3 pb-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('settings.back')}
            onPress={() => router.back()}
            className="h-12 w-12 items-center justify-center rounded-full border border-outline-variant/60 bg-surface shadow-sm active:scale-95">
            <Icon name="arrow_back" color="on-surface" mirrorInRTL />
          </Pressable>
          <Text className="flex-1 font-headline text-headline-lg text-on-background">{t('dev.title')}</Text>
        </View>

        <Text className="font-label text-label-sm uppercase text-on-surface-variant">{t('dev.actions')}</Text>
        {ACTIONS.map(([label, action]) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            onPress={() => {
              action();
              ToastAndroid.show(t(label), ToastAndroid.SHORT);
            }}
            className={ROW}>
            <Text className="font-title text-title-md text-on-surface">{t(label)}</Text>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" onPress={() => setBroken(true)} className={ROW}>
          <Text className="font-title text-title-md text-on-surface">{t('dev.testError')}</Text>
        </Pressable>

        <Text className="pt-3 font-label text-label-sm uppercase text-on-surface-variant">{t('dev.screens')}</Text>
        {SCREENS.map(([href, label]) => (
          <Link key={label} href={href} asChild>
            <Pressable className={ROW}>
              <Text className="font-title text-title-md text-on-surface">{t(label)}</Text>
            </Pressable>
          </Link>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
