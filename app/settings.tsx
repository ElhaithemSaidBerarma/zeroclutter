// Settings (task 3.5 rows; the full port of settings.html with notifications, privacy, rate app and
// version comes in task 4.5).
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { BehaviorRows, KeptRows, LookRows, NotifyRows } from '@/components/settings/SettingRows';
import { Text } from '@/components/Text';

export default function SettingsScreen() {
  const { t } = useTranslation();
  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-5 px-page-margin pb-8 pt-6">
        <View className="flex-row items-center gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('settings.back')}
            onPress={() => router.back()}
            className="h-12 w-12 items-center justify-center rounded-full border border-outline-variant/60 bg-surface shadow-sm active:scale-95">
            <Icon name="arrow_back" color="on-surface" mirrorInRTL />
          </Pressable>
          <Text className="flex-1 font-headline text-headline-lg text-on-background">{t('screens.settings')}</Text>
        </View>
        <Text className="font-label text-label-sm uppercase text-on-surface-variant">{t('settings.look')}</Text>
        <LookRows />
        <Text className="font-label text-label-sm uppercase text-on-surface-variant">{t('settings.cleaning')}</Text>
        <BehaviorRows />
        <KeptRows />
        <Text className="font-label text-label-sm uppercase text-on-surface-variant">
          {t('settings.notifications')}
        </Text>
        <NotifyRows />
      </ScrollView>
    </SafeAreaView>
  );
}
