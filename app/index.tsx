import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';

// Placeholder until the navigation shell (task 0.5).
export default function Index() {
  const { t } = useTranslation();
  return (
    <View className="flex-1 items-center justify-center gap-gutter-xl bg-background">
      <Text className="font-display text-display-lg-mobile text-on-background">{t('app.name')}</Text>
      <Link href="/dev/theme" asChild>
        <Pressable className="min-h-[48px] items-center justify-center rounded-full bg-primary px-gutter-xl">
          <Text className="text-center font-label text-label-lg text-on-primary">{t('dev.openThemeScreen')}</Text>
        </Pressable>
      </Link>
    </View>
  );
}
