// The three onboarding slides, ported from design/theme-1-original/.../onboarding/code.html.
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { Image } from '@/components/Image';
import { Text } from '@/components/Text';
import { useFitSize } from '@/hooks/useFitSize';
import { useTheme } from '@/theme/ThemeProvider';
import type { ColorToken } from '@/theme/tokens';

function SlideText({ title, body }: { title: string; body: string }) {
  return (
    <View className="gap-2">
      <Text className="text-center font-display text-display-lg-mobile text-on-background">{title}</Text>
      <Text className="text-center font-body text-body-lg text-on-surface-variant">{body}</Text>
    </View>
  );
}

const CARD = 'rounded-xl bg-surface shadow-lg border border-outline-variant/50';

/**
 * The design's square card is 320px (max-w-xs). On shorter phones it shrinks so the
 * slide, dots and button fit without scrolling. ~420px = header, texts, dots, button, gaps.
 */
function useCardSize() {
  return useFitSize(420, 320, 180);
}

export function SwipeSlide() {
  const { t } = useTranslation();
  const { definition } = useTheme();
  const size = useCardSize();
  return (
    <View className="items-center gap-6">
      <View
        style={{ width: size, height: size }}
        className={`${CARD} relative items-center justify-center overflow-hidden p-4`}>
        <Image
          source={require('../../../assets/images/onboarding-swipe.webp')}
          contentFit="cover"
          accessibilityLabel={t('onboarding.swipeImageAlt')}
          style={{ width: '100%', height: '100%', borderRadius: definition.radii.lg }}
        />
        <View className="absolute right-5 top-5 rotate-6 rounded-full bg-keep px-3 py-1 shadow-sm">
          <Text className="font-label text-label-sm text-on-keep">{t('onboarding.keepBadge')}</Text>
        </View>
        <View className="absolute bottom-5 left-5 -rotate-6 rounded-full bg-delete px-3 py-1 shadow-sm">
          <Text className="font-label text-label-sm text-on-delete">{t('onboarding.deleteBadge')}</Text>
        </View>
      </View>
      <SlideText title={t('onboarding.slide1Title')} body={t('onboarding.slide1Body')} />
    </View>
  );
}

type Row = { icon: IconName; title: string; body: string; box: string; circle: string; iconColor: ColorToken; text: string };

export function MediaTypesSlide() {
  const { t } = useTranslation();
  const size = useCardSize();
  const rows: Row[] = [
    {
      icon: 'photo_library',
      title: t('onboarding.photos'),
      body: t('onboarding.photosBody'),
      box: 'bg-primary-container',
      circle: 'bg-keep',
      iconColor: 'on-keep',
      text: 'text-on-primary-container',
    },
    {
      icon: 'videocam',
      title: t('onboarding.videos'),
      body: t('onboarding.videosBody'),
      box: 'bg-delete-container',
      circle: 'bg-delete',
      iconColor: 'on-delete',
      text: 'text-on-delete-container',
    },
    {
      icon: 'description',
      title: t('onboarding.files'),
      body: t('onboarding.filesBody'),
      box: 'bg-unsure-container',
      circle: 'bg-unsure',
      iconColor: 'on-unsure',
      text: 'text-on-unsure-container',
    },
  ];
  return (
    <View className="items-center gap-6">
      {/* Same width as the other slides; grows taller only if the rows need it. */}
      <View style={{ minHeight: size }} className={`${CARD} w-full max-w-xs justify-center gap-4 p-6`}>
        {rows.map((row) => (
          <View key={row.icon} className={`flex-row items-center gap-3 rounded-lg p-3 ${row.box}`}>
            <View className={`h-11 w-11 shrink-0 items-center justify-center rounded-full ${row.circle}`}>
              <Icon name={row.icon} color={row.iconColor} />
            </View>
            <View className="flex-1">
              <Text className={`text-left font-title text-title-md ${row.text}`}>{row.title}</Text>
              <Text className={`text-left font-body text-body-md opacity-80 ${row.text}`}>{row.body}</Text>
            </View>
          </View>
        ))}
      </View>
      <SlideText title={t('onboarding.slide2Title')} body={t('onboarding.slide2Body')} />
    </View>
  );
}

// Design has only a lock icon here; owner asked for an illustration (designs/onboarding-privacy,
// generated in the same style as slide 1). The "Offline & Private" badge is kept on the card.
export function PrivacySlide() {
  const { t } = useTranslation();
  const { definition } = useTheme();
  const size = useCardSize();
  return (
    <View className="items-center gap-6">
      <View
        style={{ width: size, height: size }}
        className={`${CARD} relative items-center justify-center overflow-hidden p-4`}>
        <Image
          source={require('../../../assets/images/onboarding-privacy.webp')}
          contentFit="cover"
          accessibilityLabel={t('onboarding.privacyImageAlt')}
          style={{ width: '100%', height: '100%', borderRadius: definition.radii.lg }}
        />
        <View className="absolute bottom-5 self-center rounded-full bg-keep px-4 py-1.5 shadow-sm">
          <Text className="font-label text-label-sm text-on-keep">{t('onboarding.privateBadge')}</Text>
        </View>
      </View>
      <SlideText title={t('onboarding.slide3Title')} body={t('onboarding.slide3Body')} />
    </View>
  );
}

export const SLIDES = [SwipeSlide, MediaTypesSlide, PrivacySlide];
