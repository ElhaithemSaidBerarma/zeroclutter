// Full-screen look at one photo or video (owner, 2027-01-01): hold an item in Duplicates, Bin or Kept.
// Photos: pinch or double tap to zoom, drag when zoomed, tap to close. Videos play with sound controls.
import { createVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ToastAndroid, useWindowDimensions, View } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/Icon';
import { Image } from '@/components/Image';
import { openFile } from '@/services/files';
import i18n from '@/i18n';

export type ViewerItem = { source: 'photo' | 'video' | 'file'; uri: string };

const MAX_ZOOM = 5;
const DOUBLE_TAP_ZOOM = 2.5;

/** Keeps the item being looked at. Files have their own viewers, so they open in the phone's app. */
export function useViewer() {
  const [item, setItem] = useState<ViewerItem | null>(null);
  const open = (next: ViewerItem) => {
    if (next.source !== 'file') setItem(next);
    else
      void openFile(next.uri, null).then((ok) => {
        if (!ok) ToastAndroid.show(i18n.t('files.openFailed'), ToastAndroid.SHORT);
      });
  };
  return { open, viewer: <PhotoViewer item={item} onClose={() => setItem(null)} /> };
}

function PhotoViewer({ item, onClose }: { item: ViewerItem | null; onClose: () => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={item !== null}
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      {/* A Modal is its own window, so gestures need their own root. */}
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View className="flex-1 bg-background">
          {item?.source === 'video' ? (
            <VideoPlayer key={item.uri} uri={item.uri} />
          ) : (
            item && <ZoomablePhoto key={item.uri} uri={item.uri} onClose={onClose} />
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('viewer.close')}
            onPress={onClose}
            style={{ top: insets.top + 12 }}
            className="absolute end-4 h-12 w-12 items-center justify-center rounded-full border border-outline-variant/60 bg-surface shadow-md active:scale-95">
            <Icon name="close" color="on-surface" />
          </Pressable>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

function ZoomablePhoto({ uri, onClose }: { uri: string; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const scale = useSharedValue(1);
  const startScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  /** After a gesture: back inside the zoom limits, and no empty space at the edges. */
  const settle = (zoom: number) => {
    'worklet';
    const s = Math.min(Math.max(zoom, 1), MAX_ZOOM);
    const maxX = (width * (s - 1)) / 2;
    const maxY = (height * (s - 1)) / 2;
    scale.value = withTiming(s);
    x.value = withTiming(Math.min(Math.max(x.value, -maxX), maxX));
    y.value = withTiming(Math.min(Math.max(y.value, -maxY), maxY));
  };

  const pinch = usePinchGesture({
    onActivate: () => {
      'worklet';
      startScale.value = scale.value;
    },
    onUpdate: (e) => {
      'worklet';
      scale.value = Math.min(Math.max(startScale.value * e.scale, 0.8), MAX_ZOOM * 1.2);
    },
    onDeactivate: () => {
      'worklet';
      settle(scale.value);
    },
  });
  const pan = usePanGesture({
    onActivate: () => {
      'worklet';
      startX.value = x.value;
      startY.value = y.value;
    },
    onUpdate: (e) => {
      'worklet';
      if (scale.value <= 1) return;
      x.value = startX.value + e.translationX;
      y.value = startY.value + e.translationY;
    },
    onDeactivate: () => {
      'worklet';
      settle(scale.value);
    },
  });
  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: () => {
      'worklet';
      settle(scale.value > 1.1 ? 1 : DOUBLE_TAP_ZOOM);
    },
  });
  const singleTap = useTapGesture({
    onActivate: () => {
      'worklet';
      if (scale.value <= 1.1) scheduleOnRN(onClose);
    },
  });
  const gesture = useSimultaneousGestures(pinch, pan, useExclusiveGestures(doubleTap, singleTap));

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: scale.value }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[{ width, height }, style]}>
        {/* Laid out at double size and shown at half: the photo is decoded with enough detail to zoom in. */}
        <Image
          source={{ uri }}
          contentFit="contain"
          transition={0}
          style={{
            position: 'absolute',
            left: -width / 2,
            top: -height / 2,
            width: width * 2,
            height: height * 2,
            transform: [{ scale: 0.5 }],
          }}
        />
      </Animated.View>
    </GestureDetector>
  );
}

function VideoPlayer({ uri }: { uri: string }) {
  // Created and released by hand, for the same reason as in VideoCard.
  const [player] = useState(() => {
    const p = createVideoPlayer(uri);
    p.loop = true;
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
  return <VideoView player={player} contentFit="contain" nativeControls style={{ flex: 1 }} />;
}
