import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ToastAndroid, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { ShareCard, type CardRef } from '@/components/ShareCard';
import { Text } from '@/components/Text';
import { HOME_ROUTE } from '@/constants/routes';
import { loadGarden } from '@/services/garden';
import { askAfterFirstClean } from '@/services/notifications';
import { shareAvailable, shareCard } from '@/services/share';
import type { ColorToken } from '@/theme/tokens';
import { formatBytes } from '@/utils/format';

// Decorative confetti from the design: [position classes, shape classes].
const CONFETTI = [
  ['top-8 left-8', 'h-3.5 w-3.5 rounded-sm bg-keep rotate-12'],
  ['top-14 right-12', 'h-3 w-3 rounded-full bg-unsure'],
  ['top-24 left-20', 'h-2 w-4 rounded-full bg-delete -rotate-45'],
  ['top-10 left-1/2', 'h-3 w-3 rounded-sm bg-keep rotate-45'],
  ['top-28 right-8', 'h-2 w-3.5 rounded-full bg-unsure rotate-12'],
  ['top-40 left-10', 'h-2.5 w-2.5 rounded-full bg-keep'],
  ['top-36 right-24', 'h-3 w-3 rounded-sm bg-delete -rotate-12'],
] as const;

// Port of success (theme-1-original) + "Share my result" story card (task 4.5).
export default function SuccessScreen() {
  // Task 4.4: the reminder question comes only after a first successful clean, once.
  useEffect(() => {
    const timer = setTimeout(askAfterFirstClean, 1200);
    return () => clearTimeout(timer);
  }, []);
  const { t } = useTranslation();
  const card = useRef<CardRef>(null);
  const [sharing, setSharing] = useState(false);
  const [streak] = useState(() => loadGarden().streak);
  const params = useLocalSearchParams<{ bytes?: string; photos?: string; videos?: string; files?: string }>();
  const num = (v?: string) => Number(v) || 0;
  const photos = num(params.photos);
  const videos = num(params.videos);
  const files = num(params.files);

  const stats: {
    icon: IconName;
    color: ColorToken;
    value: number;
    label: 'success.photos' | 'success.videos' | 'success.files';
  }[] = [
    { icon: 'photo', color: 'primary', value: photos, label: 'success.photos' },
    { icon: 'videocam', color: 'delete', value: videos, label: 'success.videos' },
    { icon: 'description', color: 'unsure', value: files, label: 'success.files' },
  ];

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View pointerEvents="none" className="absolute inset-x-0 top-0 h-64 overflow-hidden">
        {CONFETTI.map(([pos, shape]) => (
          <View key={pos} className={`absolute ${pos} ${shape}`} />
        ))}
      </View>
      <View className="flex-1 justify-between gap-6 px-page-margin py-8">
        <View className="flex-1 items-center justify-center gap-6 pt-8">
          <View className="h-24 w-24 items-center justify-center rounded-full bg-keep shadow-lg">
            <Icon name="celebration" color="on-keep" size={48} />
          </View>
          <View className="items-center gap-1.5">
            <Text className="text-center font-display text-display-lg text-on-background">
              {t('success.freed', { size: formatBytes(num(params.bytes)) })}
            </Text>
            <Text className="text-center font-body text-body-lg text-on-surface-variant">
              {t('success.movedToTrash', { count: photos + videos + files })}
            </Text>
          </View>
          <View accessibilityLabel={t('success.breakdown')} className="w-full flex-row gap-3">
            {stats.map((s) => (
              <View
                key={s.label}
                className="flex-1 items-center gap-1 rounded-xl border border-outline-variant/50 bg-surface p-4 shadow-md">
                <Icon name={s.icon} color={s.color} />
                <Text className="font-headline text-headline-md text-on-surface">{s.value}</Text>
                <Text className="font-label text-label-sm text-on-surface-variant">{t(s.label)}</Text>
              </View>
            ))}
          </View>
        </View>
        <View className="gap-3">
          {shareAvailable() && (
            <Button
              variant="secondary"
              label={t('share.button')}
              disabled={sharing}
              trailing={<Icon name="share" color="on-surface" size={20} />}
              onPress={async () => {
                setSharing(true);
                const ok = await shareCard(card, t('share.button')).catch(() => false);
                setSharing(false);
                if (!ok) ToastAndroid.show(t('share.failed'), ToastAndroid.SHORT);
              }}
            />
          )}
          <Button label={t('success.keepCleaning')} onPress={() => router.replace(HOME_ROUTE)} />
        </View>
      </View>
      <ShareCard ref={card} bytes={num(params.bytes)} items={photos + videos + files} streak={streak} />
    </SafeAreaView>
  );
}
