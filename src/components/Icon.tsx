import { SymbolView } from 'expo-symbols';

import { useTheme } from '@/theme/ThemeProvider';
import type { ColorToken } from '@/theme/tokens';

// Material Symbols (the design's icon set) on Android, SF Symbols on iPhone.
// Add icons here as screens need them: name from the Stitch HTML → iPhone equivalent.
const ICONS = {
  home: { android: 'home', ios: 'house' },
  layers: { android: 'layers', ios: 'square.stack.3d.up' },
  grid_view: { android: 'grid_view', ios: 'square.grid.2x2' },
  park: { android: 'park', ios: 'tree' },
  delete: { android: 'delete', ios: 'trash' },
  bar_chart: { android: 'bar_chart', ios: 'chart.bar' },
} as const;

export type IconName = keyof typeof ICONS;

type Props = {
  name: IconName;
  /** Theme color token, e.g. 'primary' or 'on-surface-variant'. */
  color?: ColorToken;
  size?: number;
};

export function Icon({ name, color = 'on-surface', size = 24 }: Props) {
  const { colors } = useTheme();
  return <SymbolView name={ICONS[name]} tintColor={colors[color]} size={size} />;
}
