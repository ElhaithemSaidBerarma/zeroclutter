// Storage treemap (task 3.3): absolutely positioned views, labels as normal Text (app fonts, Arabic). Tap a block to choose it. Layout: utils/treemap (squarified).
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { useTheme } from '@/theme/ThemeProvider';
import type { ColorToken } from '@/theme/tokens';
import { formatBytes } from '@/utils/format';
import { squarify } from '@/utils/treemap';

export type TreemapBlock = {
  id: string;
  label: string;
  bytes: number;
  /** Background and text tokens; the screen picks them (folders vs "apps & system" vs "files here"). */
  color: ColorToken;
  textColor: ColorToken;
};

type Props = {
  blocks: TreemapBlock[];
  height: number;
  selectedId?: string | null;
  onPress: (block: TreemapBlock) => void;
};

const GAP = 4;
const RADIUS = 8;

export function Treemap({ blocks, height, selectedId, onPress }: Props) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  // Softer than true proportions (owner, 2026-12-23): area follows the square root of the size, with a
  // floor, so big folders stay bigger but every block is large enough to carry its name.
  const rects = useMemo(() => {
    if (width <= 0 || blocks.length === 0) return [];
    const roots = blocks.map((b) => Math.sqrt(Math.max(b.bytes, 0)));
    const floor = Math.max(...roots) * 0.22;
    return squarify(
      blocks.map((b, i) => ({ value: Math.max(roots[i], floor), data: b })),
      width,
      height,
    );
  }, [blocks, width, height]);

  const hit = (x: number, y: number) =>
    rects.find((r) => x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height);

  return (
    <Pressable
      accessibilityRole="image"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      onPress={(e) => {
        const r = hit(e.nativeEvent.locationX, e.nativeEvent.locationY);
        if (r) onPress(r.data);
      }}
      style={{ height }}>
      {/* Plain views (2026-12-24): Skia's native compile ran the free EAS builder out of memory, and the
          map never shows more than ~60 blocks, which views draw easily. */}
      {rects.map((r) => {
        const w = Math.max(r.width - GAP, 1);
        const h = Math.max(r.height - GAP, 1);
        const labelled = r.width >= 40 && r.height >= 26;
        return (
          <View
            key={r.data.id}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: r.x + GAP / 2,
              top: r.y + GAP / 2,
              width: w,
              height: h,
              borderRadius: Math.min(RADIUS, w / 2, h / 2),
              backgroundColor: colors[r.data.color],
              borderWidth: r.data.id === selectedId ? 2 : 0,
              borderColor: colors['on-surface'],
            }}
            className={`justify-between ${r.width > 70 && r.height > 50 ? 'p-2' : 'p-1'}`}>
            {/* Labels only where they fit. Color via style: runtime class names are not generated. */}
            {labelled && (
              <Text
                numberOfLines={1}
                style={{ color: colors[r.data.textColor] }}
                className={`font-label ${r.width > 120 && r.height > 70 ? 'text-title-md' : 'text-label-sm'}`}>
                {r.data.label}
              </Text>
            )}
            {labelled && r.height >= 44 && (
              <Text numberOfLines={1} style={{ color: colors[r.data.textColor] }} className="font-label text-label-sm">
                {formatBytes(r.data.bytes)}
              </Text>
            )}
          </View>
        );
      })}
    </Pressable>
  );
}
