// Garden v2 (task 6.7): Zitouna's circle with a gentle sway and weeds for new photos since the last clean.
// Animations stop when the phone's "remove animations" setting is on.
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';

import { Icon } from '@/components/Icon';
import { Image } from '@/components/Image';
import { Text } from '@/components/Text';
import { weedSpot } from '@/utils/weeds';

const SIZE = 208;
const WEED = 34;

export function ZitounaHero({
  art,
  wilting,
  weeds,
  newPhotos,
  onWeeds,
}: {
  art: number;
  wilting: boolean;
  weeds: number;
  newPhotos: number;
  onWeeds: () => void;
}) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const sway = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion || wilting) {
      cancelAnimation(sway);
      sway.value = 0;
      return;
    }
    const half = { duration: 1800, easing: Easing.inOut(Easing.sin) };
    sway.value = withRepeat(withSequence(withTiming(1, half), withTiming(-1, half)), -1, true);
    return () => cancelAnimation(sway);
  }, [reduceMotion, wilting, sway]);

  const swayStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${sway.value * 1.5}deg` }],
  }));

  return (
    <View className="items-center gap-2">
      <View style={{ width: SIZE, height: SIZE }}>
        <View
          className={`h-full w-full items-center justify-center overflow-hidden rounded-full shadow-lg ${
            wilting ? 'border-4 border-delete' : 'border border-outline-variant/60'
          }`}
          style={{ backgroundColor: '#FAF8F4' }}>
          {/* Sway from the base of the trunk, like wind. */}
          <Animated.View style={[{ width: SIZE, height: SIZE, transformOrigin: 'bottom' }, swayStyle]}>
            <Image source={art} style={{ width: SIZE, height: SIZE }} contentFit="cover" />
          </Animated.View>
        </View>
        {Array.from({ length: weeds }, (_, i) => (
          <Animated.View
            key={i}
            entering={reduceMotion ? undefined : ZoomIn.delay(i * 90).springify()}
            pointerEvents="none"
            className="absolute items-center justify-center rounded-full bg-surface shadow-sm"
            style={{ width: WEED, height: WEED, ...weedSpot(i, weeds, SIZE, WEED) }}>
            <Icon name="grass" color="unsure" size={20} />
          </Animated.View>
        ))}
      </View>
      {weeds > 0 && (
        <Pressable
          accessibilityRole="button"
          onPress={onWeeds}
          className="min-h-12 flex-row items-center gap-1.5 rounded-full bg-unsure-container px-3.5 active:scale-95">
          <Icon name="grass" color="on-unsure-container" size={16} />
          <Text className="font-label text-label-sm text-on-unsure-container">
            {t('garden.weeds', { count: newPhotos })}
          </Text>
        </Pressable>
      )}
    </View>
  );
}
