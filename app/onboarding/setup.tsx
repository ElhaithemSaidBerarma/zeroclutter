// First setup (task 3.5, owner 2026-12-23): after the slides, before the photo permission. Not in
// Stitch: same layout style as the other onboarding screens. Everything applies at once and can be
// changed later in Settings (same rows).
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { BehaviorRows, LookRows } from '@/components/settings/SettingRows';
import { Text } from '@/components/Text';

export default function SetupScreen() {
  const { t } = useTranslation();
  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-5 px-page-margin py-6">
        <View className="items-center gap-3 pt-2">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-keep shadow-sm">
            <Icon name="tune" color="on-keep" size={30} />
          </View>
          <Text className="text-center font-display text-display-lg-mobile text-on-background">{t('setup.title')}</Text>
          <Text className="text-center font-body text-body-md text-on-surface-variant">{t('setup.body')}</Text>
        </View>
        <LookRows />
        <BehaviorRows />
        <View className="gap-2 pb-2">
          <Button
            label={t('setup.continue')}
            onPress={() => router.replace('/permission')}
            trailing={<Icon name="arrow_forward" color="on-keep" size={18} mirrorInRTL />}
          />
          <Text className="text-center font-label text-label-sm text-on-surface-variant">{t('setup.later')}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
