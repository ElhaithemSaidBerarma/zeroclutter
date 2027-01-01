// Shown instead of a white screen when the app hits an unexpected error (owner, 2027-01-01).
import { reloadAppAsync } from 'expo';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';

export function CrashScreen({ message }: { message: string }) {
  const { t } = useTranslation();
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-1 items-center justify-center gap-4 px-page-margin">
        <View className="h-20 w-20 items-center justify-center rounded-full bg-unsure-container">
          <Icon name="warning" color="on-unsure-container" size={36} />
        </View>
        <Text className="text-center font-headline text-headline-md text-on-background">{t('errors.crashTitle')}</Text>
        <Text className="text-center font-body text-body-lg text-on-surface-variant">{t('errors.crashBody')}</Text>
        <Text numberOfLines={4} className="text-center font-body text-label-sm text-on-surface-variant">
          {message}
        </Text>
      </View>
      <View className="px-page-margin pb-6">
        <Button label={t('errors.restart')} onPress={() => void reloadAppAsync('Restart after an error')} />
      </View>
    </SafeAreaView>
  );
}
