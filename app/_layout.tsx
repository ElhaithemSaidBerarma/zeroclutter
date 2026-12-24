import '../global.css';
import '@/i18n';

import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Text } from '@/components/Text';
import { db } from '@/db/client';
import migrations from '@/db/migrations';
import { incrementSetting } from '@/db/queries/settings';
import { initCrashReports } from '@/services/crash';
import { isNotifyOn, listenToNotifications, rescheduleNotifications } from '@/services/notifications';
import { checkSmartIfDue } from '@/services/smartNotify';
import { syncBackgroundTask } from '@/tasks/background';
import { startScoring } from '@/services/photoScores';
import { isPro } from '@/services/pro';

import { FONT_FILES } from '@/theme/fonts';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

initCrashReports(); // task 4.6: does nothing until a Sentry DSN is set
SplashScreen.preventAutoHideAsync();

function DatabaseError({ message }: { message: string }) {
  const { t } = useTranslation();
  return (
    <View className="flex-1 items-center justify-center gap-gutter-md bg-background px-page-margin">
      <Text className="text-center font-headline text-headline-md text-on-background">{t('errors.databaseTitle')}</Text>
      <Text className="text-center font-body text-body-md text-on-surface-variant">{message}</Text>
    </View>
  );
}

/** Task 4.4: rebuild Zitouna's reminders on open and on leaving (today's swipes cancel today's nudge). */
function NotificationBridge() {
  useEffect(() => {
    const stop = listenToNotifications();
    // Task 6.8: look for a smart message first, and keep the background check registered.
    void checkSmartIfDue(isNotifyOn())
      .catch(() => null)
      .then(() => rescheduleNotifications());
    void syncBackgroundTask(isNotifyOn()).catch(() => undefined);
    // Pro: score photos quietly after start-up, so Duplicates / Blurry are ready when opened.
    const scoring = setTimeout(() => {
      if (isPro()) void startScoring();
    }, 8000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' || state === 'background') void rescheduleNotifications();
    });
    return () => {
      stop();
      sub.remove();
      clearTimeout(scoring);
    };
  }, []);
  return null;
}

function ThemedStack() {
  const { scheme } = useTheme();
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
      <NotificationBridge />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(FONT_FILES);
  // Creates or upgrades the database on every start; already-applied migrations are skipped.
  const migration = useMigrations(db, migrations);
  const dbDone = migration.success || !!migration.error;
  const ready = (fontsLoaded || !!fontError) && dbDone;

  useEffect(() => {
    if (migration.success) incrementSetting('dev.launchCount');
  }, [migration.success]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        {migration.error ? <DatabaseError message={migration.error.message} /> : <ThemedStack />}
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
