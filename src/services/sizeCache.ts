// File sizes never change for a given media id, so they are read once and remembered (saved in settings).
// Reading thousands of sizes on every visit froze the Decks screen and slowed the Big videos deck.
import { getSetting, setSetting } from '@/db/queries/settings';

import { fileSize } from './media';

const KEY = 'media.sizes';
let cache: Map<string, number> | null = null;
let dirty = false;

function load(): Map<string, number> {
  if (!cache) {
    try {
      cache = new Map(Object.entries(JSON.parse(getSetting(KEY) ?? '{}') as Record<string, number>));
    } catch {
      cache = new Map();
    }
  }
  return cache;
}

/** Remembered size, or read it now (one file stat) and remember it. */
export function sizeOf(item: { platformId: string; uri: string; file?: { size: number } }): number {
  if (item.file) return item.file.size; // files: size came with the listing
  const map = load();
  let size = map.get(item.platformId);
  if (size === undefined) {
    size = fileSize(item.uri) ?? 0;
    map.set(item.platformId, size);
    dirty = true;
  }
  return size;
}

/** Remember a size that came from elsewhere (the native media-by-size query). */
export function rememberSize(platformId: string, size: number): void {
  const map = load();
  if (map.get(platformId) !== size) {
    map.set(platformId, size);
    dirty = true;
  }
}

export const isSizeKnown = (platformId: string) => load().has(platformId);

/** Write new sizes to the database (call after a batch). */
export function saveSizes(): void {
  if (!dirty || !cache) return;
  setSetting(KEY, JSON.stringify(Object.fromEntries(cache)));
  dirty = false;
}
