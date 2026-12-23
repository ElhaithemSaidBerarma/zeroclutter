import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';
import type { ColorToken } from '@/theme/tokens';

const TRAIL = 10; // dots in the moving snake
const OUTLINE = 36; // faint dots drawing the ∞

/** Point on a lemniscate (∞) for angle t, scaled to half-width a. */
function lemniscate(t: number, a: number) {
  'worklet';
  const d = 1 + Math.sin(t) * Math.sin(t);
  return { x: (a * Math.cos(t)) / d, y: (a * Math.sin(t) * Math.cos(t)) / d };
}

type Props = { width?: number; color?: ColorToken };

/** Infinite loading animation: a trail of dots running around an ∞ (owner asked for it, 2026-12-23). */
export function InfinityLoader({ width = 88, color = 'primary' }: Props) {
  const { colors } = useTheme();
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withRepeat(withTiming(Math.PI * 2, { duration: 1600, easing: Easing.linear }), -1, false);
  }, [progress]);

  const a = width / 2;
  const height = width / 2;
  return (
    <View style={{ width, height }} accessibilityRole="progressbar">
      {Array.from({ length: OUTLINE }, (_, i) => {
        const p = lemniscate((i / OUTLINE) * Math.PI * 2, a);
        return (
          <View
            key={`o${i}`}
            style={{
              position: 'absolute',
              left: a + p.x - 2,
              top: height / 2 + p.y - 2,
              width: 4,
              height: 4,
              borderRadius: 2,
              backgroundColor: colors['outline-variant'],
            }}
          />
        );
      })}
      {Array.from({ length: TRAIL }, (_, i) => (
        <TrailDot key={`t${i}`} index={i} progress={progress} a={a} height={height} color={colors[color]} />
      ))}
    </View>
  );
}

function TrailDot({
  index,
  progress,
  a,
  height,
  color,
}: {
  index: number;
  progress: SharedValue<number>;
  a: number;
  height: number;
  color: string;
}) {
  const size = 9 - index * 0.6;
  const style = useAnimatedStyle(() => {
    const p = lemniscate(progress.value - index * 0.16, a);
    return { transform: [{ translateX: a + p.x - size / 2 }, { translateY: height / 2 + p.y - size / 2 }] };
  });
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: 0,
          top: 0,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity: 1 - index / TRAIL,
        },
        style,
      ]}
    />
  );
}
