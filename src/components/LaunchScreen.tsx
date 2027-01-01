// Opening screen (owner, 2027-01-01): logo, name, what the app does and the ∞ loader. Shown on every cold
// start or reload, over the app while it loads. Android draws the logo alone first (system splash), at the
// same place and size, so the two look like one screen.
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { Image } from '@/components/Image';
import { InfinityLoader } from '@/components/InfinityLoader';
import { Text } from '@/components/Text';

/** Long enough to read the name and description; the app loads underneath meanwhile. */
export const LAUNCH_MS = 2000;
const LOGO = 120; // same as imageWidth of expo-splash-screen in app.config.ts

export function LaunchScreen({ onReady }: { onReady: () => void }) {
  const { t } = useTranslation();
  return (
    <Animated.View
      exiting={FadeOut.duration(320)}
      onLayout={onReady}
      className="absolute inset-0 items-center justify-center bg-background">
      <Image
        source={require('../../assets/images/splash-icon.png')}
        transition={0}
        style={{ width: LOGO, height: LOGO }}
      />
      <Animated.View
        entering={FadeIn.duration(400)}
        style={{ top: '50%', marginTop: LOGO / 2 + 24 }}
        className="absolute inset-x-0 items-center gap-2 px-page-margin">
        <Text className="text-center font-display text-display-lg-mobile text-on-background">{t('app.name')}</Text>
        <Text className="text-center font-body text-body-lg text-on-surface-variant">{t('app.tagline')}</Text>
        <View className="pt-8">
          <InfinityLoader />
        </View>
      </Animated.View>
    </Animated.View>
  );
}
