import type { ReactNode } from 'react';
import { View } from 'react-native';

type Props = {
  /** 0..1 */
  progress: number;
  size: number;
  stroke: number;
  children?: ReactNode;
};

/**
 * Storage ring from the Home design, drawn with plain views (no SVG library): two half rings rotate
 * behind half-width clips. Starts at 12 o'clock and fills clockwise.
 */
export function ProgressRing({ progress, size, stroke, children }: Props) {
  const p = Math.min(Math.max(progress, 0), 1);
  const half = size / 2;
  const ring = { width: size, height: size, borderRadius: half, borderWidth: stroke };
  const firstTurn = `${Math.min(p, 0.5) * 360}deg`;
  const secondTurn = `${Math.max(p - 0.5, 0) * 360}deg`;

  return (
    <View style={{ width: size, height: size }}>
      <View style={ring} className="absolute border-surface-container" />
      {/* 0-50 %: the left half ring turns into the right-hand clip. */}
      <View style={{ position: 'absolute', left: half, width: half, height: size, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', left: -half, width: size, height: size, transform: [{ rotate: firstTurn }] }}>
          <View style={{ width: half, height: size, overflow: 'hidden' }}>
            <View style={ring} className="border-keep" />
          </View>
        </View>
      </View>
      {/* 50-100 %: the right half ring turns into the left-hand clip. */}
      {p > 0.5 && (
        <View style={{ position: 'absolute', left: 0, width: half, height: size, overflow: 'hidden' }}>
          <View style={{ width: size, height: size, transform: [{ rotate: secondTurn }] }}>
            <View style={{ position: 'absolute', left: half, width: half, height: size, overflow: 'hidden' }}>
              <View style={[ring, { marginLeft: -half }]} className="border-keep" />
            </View>
          </View>
        </View>
      )}
      <View className="absolute inset-0 items-center justify-center px-4">{children}</View>
    </View>
  );
}
