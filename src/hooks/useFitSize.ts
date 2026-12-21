import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Stitch screens are drawn for an 884px-tall phone. On shorter phones a fixed-size
 * illustration pushes the buttons off screen. This returns a size that fits:
 * the screen's usable height minus `reserved` (everything else on the screen),
 * kept between `min` and `max` (the design's size).
 */
export function useFitSize(reserved: number, max: number, min: number): number {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const available = height - insets.top - insets.bottom - reserved;
  return Math.round(Math.max(min, Math.min(max, available)));
}
