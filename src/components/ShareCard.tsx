// The story-size picture shared from the success screen (task 4.5). Drawn off screen at 360x640 and
// captured at 1080x1920. Totals only: no file names or thumbnails (privacy rule).
import type { ComponentRef, Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { formatBytes } from '@/utils/format';

export type CardRef = ComponentRef<typeof View>;
type Props = { bytes: number; items: number; streak: number; ref?: Ref<CardRef> };

export function ShareCard({ bytes, items, streak, ref }: Props) {
  const { t } = useTranslation();
  return (
    // collapsable={false}: Android must keep a real view to take the picture of.
    <View
      ref={ref}
      collapsable={false}
      pointerEvents="none"
      style={{ position: 'absolute', left: -10000, top: 0, width: 360, height: 640 }}
      className="justify-between overflow-hidden bg-background p-8">
      <View className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary-container" />
      <View className="absolute -bottom-20 -left-12 h-48 w-48 rounded-full bg-unsure-container" />
      <View className="flex-row items-center gap-2">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-keep">
          <Icon name="eco" color="on-keep" size={22} />
        </View>
        <Text className="font-headline text-headline-md text-on-background">{t('app.name')}</Text>
      </View>
      <View className="gap-3">
        <Text className="font-label text-label-lg uppercase text-on-surface-variant">{t('share.iFreed')}</Text>
        <Text className="font-display text-display-lg text-on-background" style={{ fontSize: 64, lineHeight: 72 }}>
          {formatBytes(bytes)}
        </Text>
        <Text className="font-body text-body-lg text-on-surface-variant">{t('share.items', { count: items })}</Text>
        {streak > 0 && (
          <View className="mt-2 flex-row items-center gap-2 self-start rounded-full bg-unsure-container px-4 py-2">
            <Icon name="local_fire_department" color="on-unsure-container" size={20} />
            <Text className="font-label text-label-lg text-on-unsure-container">
              {t('share.streak', { count: streak })}
            </Text>
          </View>
        )}
      </View>
      <View className="gap-1">
        <Text className="font-title text-title-md text-on-background">{t('share.tagline')}</Text>
        <Text className="font-body text-body-md text-on-surface-variant">{t('share.private')}</Text>
      </View>
    </View>
  );
}
