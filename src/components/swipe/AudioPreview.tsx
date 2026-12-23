// Play / pause for audio cards. expo-audio is only loaded when the installed build has it, so older
// dev builds keep working (they show no controls).
import { requireOptionalNativeModule } from 'expo';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { I18nManager, Pressable, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { formatDuration } from '@/utils/format';

type ExpoAudio = typeof import('expo-audio');
const audio: ExpoAudio | null = requireOptionalNativeModule('ExpoAudio')
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require('expo-audio') as ExpoAudio)
  : null;

export const audioSupported = audio !== null;

export function AudioPreview({ uri }: { uri: string }) {
  return audio ? <Player uri={uri} lib={audio} /> : null;
}

function Player({ uri, lib }: { uri: string; lib: ExpoAudio }) {
  const { t } = useTranslation();
  // Released automatically when the card leaves the top (component unmounts).
  const player = lib.useAudioPlayer(uri);
  const status = lib.useAudioPlayerStatus(player);
  const duration = status.duration || 0;
  // While the finger is on the bar, show where it is; seek when it lifts (owner, 2026-12-23).
  const [drag, setDrag] = useState<number | null>(null);
  const [barWidth, setBarWidth] = useState(1);
  const rtl = I18nManager.isRTL; // the bar fills from the right in Arabic
  const fraction = (x: number) => {
    const f = Math.min(Math.max(x / barWidth, 0), 1);
    return rtl ? 1 - f : f;
  };
  const progress = drag ?? (duration > 0 ? Math.min(status.currentTime / duration, 1) : 0);

  // minDistance 0: the bar takes the touch at once, so the card does not swipe while seeking.
  const seek = usePanGesture({
    minDistance: 0,
    runOnJS: true,
    onBegin: (e) => setDrag(fraction(e.x)),
    onUpdate: (e) => setDrag(fraction(e.x)),
    onFinalize: (e) => {
      const target = fraction(e.x);
      setDrag(null);
      if (duration > 0) void player.seekTo(target * duration);
    },
  });

  const toggle = () => {
    if (status.playing) player.pause();
    else {
      if (status.didJustFinish || (duration > 0 && status.currentTime >= duration - 0.2)) void player.seekTo(0);
      player.play();
    }
  };

  return (
    <View className="w-full gap-3">
      <View className="items-center">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(status.playing ? 'files.pause' : 'files.play')}
          onPress={toggle}
          className="h-16 w-16 items-center justify-center rounded-full bg-primary shadow-md active:scale-95">
          <Icon name={status.playing ? 'pause' : 'play_arrow'} color="on-primary" size={34} />
        </Pressable>
      </View>
      <GestureDetector gesture={seek}>
        <View
          accessibilityRole="adjustable"
          accessibilityLabel={t('files.seek')}
          onLayout={(e) => setBarWidth(Math.max(e.nativeEvent.layout.width, 1))}
          className="h-10 w-full justify-center">
          <View className="h-2 w-full overflow-hidden rounded-full bg-outline-variant/60">
            <View className="h-full rounded-full bg-primary" style={{ width: `${progress * 100}%` }} />
          </View>
          <View
            pointerEvents="none"
            className={`absolute rounded-full bg-primary shadow-sm ${drag !== null ? 'h-6 w-6' : 'h-4 w-4'}`}
            style={{
              start: progress * barWidth,
              transform: [{ translateX: (rtl ? 1 : -1) * (drag !== null ? 12 : 8) }],
            }}
          />
        </View>
      </GestureDetector>
      <View className="flex-row justify-between">
        <Text className="font-label text-label-sm text-on-surface-variant">
          {formatDuration(drag !== null ? drag * duration : status.currentTime)}
        </Text>
        <Text className="font-label text-label-sm text-on-surface-variant">
          {duration > 0 ? formatDuration(duration) : '–'}
        </Text>
      </View>
    </View>
  );
}
