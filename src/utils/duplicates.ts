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
  /** 16x16 grey copy, 512 hex chars (native signature v2); missing on photos scored by the first build. */
  grey?: string | null;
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
/** Shape check on the 16x16 grey copies: correlation at least this, average difference at most MAX_GREY_DIFF. */
export const MIN_CORRELATION = 0.9;
export const MAX_GREY_DIFF = 14;

const bitCount = (x: number) => {
  let bits = 0;
  for (x >>>= 0; x; x &= x - 1) bits++;
  return bits;
};

/** Best photo of a group: sharpest, then most pixels, then biggest file. */
export function pickBest<T extends ScoredPhoto>(group: T[]): T {
  return [...group].sort(
    (a, b) => b.sharpness - a.sharpness || b.width * b.height - a.width * a.height || b.sizeBytes - a.sizeBytes,
  )[0];
}

export function parseGrey(hex: string): Uint8Array | null {
  if (hex.length !== 512) return null;
  const out = new Uint8Array(256);
  for (let i = 0; i < 256; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

/** Same picture, shape to shape: high correlation and close brightness. Flat (blank) images never match. */
export function greyMatch(a: Uint8Array, b: Uint8Array): boolean {
  let sa = 0,
    sb = 0,
    diff = 0;
  for (let i = 0; i < 256; i++) {
    sa += a[i];
    sb += b[i];
    diff += Math.abs(a[i] - b[i]);
  }
  if (diff / 256 > MAX_GREY_DIFF) return false;
  const ma = sa / 256,
    mb = sb / 256;
  let cov = 0,
    va = 0,
    vb = 0;
  for (let i = 0; i < 256; i++) {
    const da = a[i] - ma,
      db = b[i] - mb;
    cov += da * db;
    va += da * da;
    vb += db * db;
  }
  if (va < 256 * 4 || vb < 256 * 4) return false; // almost one colour: not enough detail to tell
  return cov / Math.sqrt(va * vb) >= MIN_CORRELATION;
}

/** Same orientation and close shape (a crop or a different camera mode is not a duplicate). */
const sameShape = (a: ScoredPhoto, b: ScoredPhoto) => {
  if (!a.width || !a.height || !b.width || !b.height) return true;
  return Math.abs(a.width / a.height - b.width / b.height) <= 0.1 * (a.width / a.height);
};

/**
 * Groups of look-alike photos (2 or more), biggest groups first. Photos are compared with the ones taken
 * close in time; a group grows through chains (A~B and B~C puts A, B and C together). The hash finds
 * candidates; the grey copies confirm them (without grey copies, only detailed images with a very close
 * hash count, since plain graphics all hash alike).
 */
export function groupDuplicates<T extends ScoredPhoto>(
  photos: T[],
  maxDistance = MAX_DISTANCE,
  maxGapMs = MAX_GAP_MS,
  /** Reads a grey copy on demand (only close candidates need one), when photos don't carry it. */
  loadGrey?: (photo: T) => string | null,
): T[][] {
  const sorted = photos.filter((p) => /^[0-9a-f]{16}$/.test(p.hash)).sort((a, b) => a.createdAt - b.createdAt);
  const hi = sorted.map((p) => parseInt(p.hash.slice(0, 8), 16));
  const lo = sorted.map((p) => parseInt(p.hash.slice(8), 16));
  const greys = new Map<number, Uint8Array | null>();
  const greyOf = (i: number) => {
    if (!greys.has(i)) {
      const hex = sorted[i].grey ?? loadGrey?.(sorted[i]) ?? null;
      greys.set(i, hex ? parseGrey(hex) : null);
    }
    return greys.get(i)!;
  };
  const detailed = (i: number) => {
    const bits = bitCount(hi[i]) + bitCount(lo[i]);
    return bits >= 12 && bits <= 52;
  };
  const parent = sorted.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length && sorted[j].createdAt - sorted[i].createdAt <= maxGapMs; j++) {
      const distance = bitCount(hi[i] ^ hi[j]) + bitCount(lo[i] ^ lo[j]);
      if (distance > maxDistance || !sameShape(sorted[i], sorted[j])) continue;
      const gi = greyOf(i),
        gj = greyOf(j);
      const same = gi && gj ? greyMatch(gi, gj) : distance <= 4 && detailed(i) && detailed(j);
      if (same) parent[find(j)] = find(i);
    }
  }
  const groups = new Map<number, T[]>();
  sorted.forEach((p, i) => {
    const root = find(i);
    const list = groups.get(root);
    if (list) list.push(p);
    else groups.set(root, [p]);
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
