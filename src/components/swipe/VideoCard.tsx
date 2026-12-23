import { createVideoPlayer, VideoView } from 'expo-video';
import { memo, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Image } from '@/components/Image';
import { Text } from '@/components/Text';
import type { MediaItem } from '@/services/media';
import { sizeOf } from '@/services/sizeCache';
import { formatBytes, formatDate, formatDuration } from '@/utils/format';

/** Size chip turns red above this (task 2.1). */
export const BIG_VIDEO_BYTES = 100 * 1024 * 1024;

type Props = { item: MediaItem; isTop: boolean; muted: boolean };

/**
 * Port of the swipe_video card. Only the top card owns a player: it is created when the card reaches
 * the top and released as soon as it leaves (unmount), so memory stays flat over long decks.
 * Cards behind show a still frame with a play icon. Tapping the card toggles sound (handled by the deck).
 */
export const VideoCard = memo(function VideoCard({ item, isTop, muted }: Props) {
  const { t } = useTranslation();
  const size = useMemo(() => sizeOf(item), [item]);
  const date = formatDate(item.createdAt);
  const big = size >= BIG_VIDEO_BYTES;

  return (
    <View className="flex-1">
      <Image
        source={{ uri: item.uri }}
        contentFit="cover"
        transition={0}
        accessibilityLabel={t('swipe.videoAlt', { date })}
        style={{ width: '100%', height: '100%' }}
      />
      {isTop && <DelayedPlayer uri={item.uri} muted={muted} />}

      <View className="absolute inset-x-4 top-4 flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2">
          <View className="rounded-full bg-surface/90 px-3.5 py-1.5 shadow-sm">
            <Text className="font-label text-label-sm text-on-surface">{date}</Text>
          </View>
          {item.durationS !== null && (
            <View className="flex-row items-center gap-1 rounded-full bg-on-surface/80 px-3 py-1.5 shadow-sm">
              <Icon name="videocam" color="surface" size={16} />
              <Text className="font-label text-label-sm text-surface">{formatDuration(item.durationS)}</Text>
            </View>
          )}
        </View>
        {size > 0 && (
          <View className={`rounded-full px-3.5 py-1.5 shadow-sm ${big ? 'bg-delete' : 'bg-surface/90'}`}>
            <Text className={`font-label text-label-sm ${big ? 'text-on-delete' : 'text-on-surface'}`}>{formatBytes(size)}</Text>
          </View>
        )}
      </View>

      {!isTop && (
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-on-surface/75 shadow-lg">
            <Icon name="play_arrow" color="surface" size={40} />
          </View>
        </View>
      )}

      {isTop && (
        <View
          pointerEvents="none"
          accessibilityLabel={t(muted ? 'swipe.unmute' : 'swipe.mute')}
          className="absolute bottom-4 right-4 h-12 w-12 items-center justify-center rounded-full bg-on-surface/75 shadow-md">
          <Icon name={muted ? 'volume_off' : 'volume_up'} color="surface" />
        </View>
      )}
    </View>
  );
});

/** Starts the player just after the previous card has flown off, so the two never compete. */
function DelayedPlayer({ uri, muted }: { uri: string; muted: boolean }) {
  const [start, setStart] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setStart(true), 260);
    return () => clearTimeout(timer);
  }, []);
  return start ? <ActivePlayer uri={uri} muted={muted} /> : null;
}

function ActivePlayer({ uri, muted }: { uri: string; muted: boolean }) {
  // Created and released by hand: useVideoPlayer released the player while the native view could still
  // receive it ("Cannot use shared object that was already released"). Releasing after the view has
  // unmounted avoids that, and the player still never outlives its card by more than a moment.
  const [player] = useState(() => {
    const p = createVideoPlayer(uri);
    p.loop = true;
    p.muted = true;
    p.play();
    return p;
  });
  useEffect(
    () => () => {
      player.pause();
      setTimeout(() => player.release(), 300);
    },
    [player],
  );
  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);
  return (
    <VideoView
      player={player}
      contentFit="cover"
      nativeControls={false}
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    />
  );
}
