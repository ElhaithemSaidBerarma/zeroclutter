// Play / pause for audio cards. expo-audio is only loaded when the installed build has it, so older
// dev builds keep working (they show no controls).
import { requireOptionalNativeModule } from 'expo';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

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
  const progress = duration > 0 ? Math.min(status.currentTime / duration, 1) : 0;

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
      <View className="h-2 w-full overflow-hidden rounded-full bg-outline-variant/60">
        <View className="h-full rounded-full bg-primary" style={{ width: `${Math.round(progress * 100)}%` }} />
      </View>
      <View className="flex-row justify-between">
        <Text className="font-label text-label-sm text-on-surface-variant">{formatDuration(status.currentTime)}</Text>
        <Text className="font-label text-label-sm text-on-surface-variant">
          {duration > 0 ? formatDuration(duration) : '–'}
        </Text>
      </View>
    </View>
  );
}
