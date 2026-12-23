// Squarified treemap layout (Bruls, Huizing, van Wijk 2000). Pure function, no React: unit-tested in
// treemap.test.ts. Blocks keep the input order's biggest-first sorting and fill the rectangle exactly.

export type TreemapInput<T> = { value: number; data: T };
export type TreemapRect<T> = { x: number; y: number; width: number; height: number; value: number; data: T };

type Box = { x: number; y: number; width: number; height: number };

/** Worst aspect ratio of a row of areas laid along a side of length `side`. */
function worst(row: number[], side: number): number {
  const sum = row.reduce((a, b) => a + b, 0);
  const max = Math.max(...row);
  const min = Math.min(...row);
  const s2 = side * side;
  const sum2 = sum * sum;
  return Math.max((s2 * max) / sum2, sum2 / (s2 * min));
}

/**
 * Lays out items (any order; zero/negative values are dropped) inside width x height.
 * Returns one rect per kept item, biggest first.
 */
export function squarify<T>(items: TreemapInput<T>[], width: number, height: number): TreemapRect<T>[] {
  const kept = items.filter((i) => i.value > 0).sort((a, b) => b.value - a.value);
  const total = kept.reduce((sum, i) => sum + i.value, 0);
  if (kept.length === 0 || width <= 0 || height <= 0) return [];

  const scale = (width * height) / total;
  const areas = kept.map((i) => i.value * scale);
  const out: TreemapRect<T>[] = [];
  let box: Box = { x: 0, y: 0, width, height };
  let start = 0;

  while (start < areas.length) {
    const side = Math.min(box.width, box.height);
    // Grow the row while it makes the blocks squarer.
    let end = start + 1;
    while (end < areas.length && worst(areas.slice(start, end + 1), side) <= worst(areas.slice(start, end), side))
      end += 1;

    const row = areas.slice(start, end);
    const rowArea = row.reduce((a, b) => a + b, 0);
    const horizontal = box.width >= box.height; // row stands along the short side
    const thickness = rowArea / side;
    let offset = 0;
    row.forEach((area, k) => {
      const length = area / thickness;
      const item = kept[start + k];
      out.push(
        horizontal
          ? { x: box.x, y: box.y + offset, width: thickness, height: length, value: item.value, data: item.data }
          : { x: box.x + offset, y: box.y, width: length, height: thickness, value: item.value, data: item.data },
      );
      offset += length;
    });
    box = horizontal
      ? { x: box.x + thickness, y: box.y, width: box.width - thickness, height: box.height }
      : { x: box.x, y: box.y + thickness, width: box.width, height: box.height - thickness };
    start = end;
  }
  return out;
}
