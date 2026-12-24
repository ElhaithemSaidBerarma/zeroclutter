// Duplicates and blurry decks (tasks 6.5 / 6.6), pure so it can be unit tested.
// A photo's hash is a 64-bit dHash (16 hex chars): near-identical photos differ by only a few bits.

export type ScoredPhoto = {
  id: string;
  hash: string;
  sharpness: number;
  createdAt: number;
  width: number;
  height: number;
  sizeBytes: number;
};

/** Bits that differ between two 16-hex-char hashes (0 = same picture, 64 = opposite). */
export function hammingDistance(a: string, b: string): number {
  let bits = 0;
  for (let i = 0; i < 16; i += 8) {
    let x = (parseInt(a.slice(i, i + 8), 16) ^ parseInt(b.slice(i, i + 8), 16)) >>> 0;
    while (x) {
      x &= x - 1;
      bits++;
    }
  }
  return bits;
}

/** Up to this many different bits counts as "the same shot". */
export const MAX_DISTANCE = 6;
/** Look-alikes must be taken within this time of each other (bursts, retakes, re-saved copies). */
export const MAX_GAP_MS = 6 * 60 * 60 * 1000;

/** Best photo of a group: sharpest, then most pixels, then biggest file. */
export function pickBest<T extends ScoredPhoto>(group: T[]): T {
  return [...group].sort(
    (a, b) => b.sharpness - a.sharpness || b.width * b.height - a.width * a.height || b.sizeBytes - a.sizeBytes,
  )[0];
}

/**
 * Groups of look-alike photos (2 or more), biggest groups first. Photos are compared with the ones taken
 * close in time; a group grows through chains (A~B and B~C puts A, B and C together).
 */
export function groupDuplicates<T extends ScoredPhoto>(
  photos: T[],
  maxDistance = MAX_DISTANCE,
  maxGapMs = MAX_GAP_MS,
): T[][] {
  const sorted = photos.filter((p) => /^[0-9a-f]{16}$/.test(p.hash)).sort((a, b) => a.createdAt - b.createdAt);
  const parent = sorted.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length && sorted[j].createdAt - sorted[i].createdAt <= maxGapMs; j++) {
      if (hammingDistance(sorted[i].hash, sorted[j].hash) <= maxDistance) parent[find(j)] = find(i);
    }
  }
  const groups = new Map<number, T[]>();
  sorted.forEach((p, i) => {
    const root = find(i);
    groups.set(root, [...(groups.get(root) ?? []), p]);
  });
  return [...groups.values()]
    .filter((g) => g.length > 1)
    .sort((a, b) => b.length - a.length || b[0].createdAt - a[0].createdAt);
}

/** Below this sharpness a photo counts as blurry (Laplacian variance on a 128px grey copy). Tuned on the phone. */
export const BLURRY_BELOW = 60;

/** Blurriest first, screenshots left out (flat screens score low but aren't blurry). */
export function blurryPhotos<T extends ScoredPhoto & { screenshot: boolean }>(photos: T[], below = BLURRY_BELOW): T[] {
  return photos
    .filter((p) => !p.screenshot && p.sharpness >= 0 && p.sharpness < below)
    .sort((a, b) => a.sharpness - b.sharpness);
}
