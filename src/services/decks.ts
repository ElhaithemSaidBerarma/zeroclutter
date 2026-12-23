// Deck engine (task 2.2). A deck = a filter + a sort over the phone's media. Built-in decks live here in
// code; the `decks` table stays for custom decks later. Screens use createDeckLoader / refreshDeckStats.
import i18n from 'i18next';

import type { IconName } from '@/components/Icon';
import { countDecidedInRange, decidedPlatformIds, unsureItems } from '@/db/queries/decks';
import { getSetting, setSetting } from '@/db/queries/settings';
import type { ColorToken } from '@/theme/tokens';

import { isSizeKnown, saveSizes, sizeOf } from './sizeCache';
import {
  deckRange,
  findAlbumIds,
  loadAllMedia,
  loadMediaPage,
  monthKey,
  parseDeck,
  PAGE_SIZE,
  type MediaItem,
  type MediaKind,
} from './media';

export type DeckKind = 'media' | 'unsure' | 'soon' | 'pro';

export type DeckDef = {
  id: string;
  label: 'decks.allPhotos' | 'decks.screenshots' | 'decks.bigVideos' | 'decks.whatsapp' | 'decks.unsure' | 'decks.files' | 'decks.duplicates' | 'decks.blurry' | 'decks.docPhotos';
  icon: IconName;
  tint: string;
  iconColor: ColorToken;
  bar: string;
  kind: DeckKind;
  wide?: boolean;
};

/** Order of the Decks screen grid (design: decks, plus All photos and Unsure). */
export const BUILT_IN_DECKS: DeckDef[] = [
  { id: 'all', label: 'decks.allPhotos', icon: 'photo_library', tint: 'bg-primary-container', iconColor: 'on-primary-container', bar: 'bg-keep', kind: 'media' },
  { id: 'screenshots', label: 'decks.screenshots', icon: 'screenshot_monitor', tint: 'bg-primary-container', iconColor: 'on-primary-container', bar: 'bg-keep', kind: 'media' },
  { id: 'big-videos', label: 'decks.bigVideos', icon: 'videocam', tint: 'bg-delete-container', iconColor: 'on-delete-container', bar: 'bg-delete', kind: 'media' },
  { id: 'whatsapp', label: 'decks.whatsapp', icon: 'chat', tint: 'bg-primary-container', iconColor: 'on-primary-container', bar: 'bg-keep', kind: 'media' },
  { id: 'unsure', label: 'decks.unsure', icon: 'question_mark', tint: 'bg-unsure-container', iconColor: 'on-unsure-container', bar: 'bg-unsure', kind: 'unsure' },
  { id: 'files', label: 'decks.files', icon: 'folder', tint: 'bg-unsure-container', iconColor: 'on-unsure-container', bar: 'bg-unsure', kind: 'soon' },
  { id: 'duplicates', label: 'decks.duplicates', icon: 'content_copy', tint: 'bg-surface-container', iconColor: 'on-surface', bar: 'bg-unsure', kind: 'pro' },
  { id: 'blurry', label: 'decks.blurry', icon: 'blur_on', tint: 'bg-surface-container', iconColor: 'on-surface', bar: 'bg-unsure', kind: 'pro' },
  { id: 'doc-photos', label: 'decks.docPhotos', icon: 'document_scanner', tint: 'bg-surface-container', iconColor: 'on-surface', bar: 'bg-unsure', kind: 'pro', wide: true },
];

const SCREENSHOTS = /screen.?shot/i;
const WHATSAPP = /whatsapp/i;

/** Everything in a deck that needs the whole list up front (album or size sorted decks). */
async function loadWholeDeck(deckId: string): Promise<MediaItem[] | null> {
  if (deckId === 'screenshots' || deckId === 'whatsapp') {
    const albums = await findAlbumIds(deckId === 'screenshots' ? SCREENSHOTS : WHATSAPP);
    const kinds: MediaKind[] = deckId === 'whatsapp' ? ['photo', 'video'] : ['photo'];
    const lists = await Promise.all(albums.map((albumId) => loadAllMedia(kinds, { albumId })));
    return lists.flat().sort((a, b) => b.createdAt - a.createdAt);
  }
  if (deckId === 'big-videos') {
    const videos = await loadAllMedia(['video']);
    await warmSizes(videos);
    return videos.sort((a, b) => sizeOf(b) - sizeOf(a));
  }
  return null;
}

export type DeckLoader = {
  /** Next batch of undecided items; [] once the deck is finished. */
  next(): Promise<MediaItem[]>;
  hasMore(): boolean;
  /** Items in the deck, decided or not (valid after the first next()). */
  total: number;
  /** Items of this deck decided before this visit (valid after the first next()). */
  decidedBefore: number;
};

function decidedSet(): Set<string> {
  const set = decidedPlatformIds('photo');
  for (const id of decidedPlatformIds('video')) set.add(id);
  return set;
}

/** Undecided items of a deck, in batches. null = unknown deck id. */
export function createDeckLoader(deckId: string): DeckLoader | null {
  if (deckId === 'unsure') {
    let served = false;
    const loader: DeckLoader = {
      total: 0,
      decidedBefore: 0,
      hasMore: () => !served,
      next: async () => {
        if (served) return [];
        served = true;
        const list = unsureItems();
        loader.total = list.length;
        return list;
      },
    };
    return loader;
  }

  if (deckId === 'screenshots' || deckId === 'whatsapp' || deckId === 'big-videos') {
    let queue: MediaItem[] | null = null;
    const loader: DeckLoader = {
      total: 0,
      decidedBefore: 0,
      hasMore: () => queue === null || queue.length > 0,
      next: async () => {
        if (queue === null) {
          const all = (await loadWholeDeck(deckId)) ?? [];
          const decided = decidedSet();
          queue = all.filter((i) => !decided.has(i.platformId));
          loader.total = all.length;
          loader.decidedBefore = all.length - queue.length;
        }
        return queue.splice(0, PAGE_SIZE);
      },
    };
    return loader;
  }

  const spec = parseDeck(deckId);
  if (!spec || spec.kind === 'unsure') return null;
  const { kind, range } = spec;
  const decided = decidedSet();
  let after: string | undefined;
  let more = true;
  const loader: DeckLoader = {
    total: 0,
    decidedBefore: countDecidedInRange(kind, range),
    hasMore: () => more,
    next: async () => {
      // Keep paging while a whole page was already decided, so the deck never looks empty by mistake.
      while (more) {
        const page = await loadMediaPage(kind, range, after);
        after = page.endCursor;
        more = page.hasNextPage;
        loader.total = page.totalCount;
        const fresh = page.items.filter((i) => !decided.has(i.platformId));
        if (fresh.length > 0) return fresh;
      }
      return [];
    },
  };
  return loader;
}

// ---- Counts and sizes for the Decks screen (cached in settings, refreshed in the background) ----

export type DeckStats = { count: number; bytes: number; reviewed: number };
export type MonthDeck = { id: string; key: string; count: number };

const STATS_KEY = 'decks.stats';
const MONTHS_KEY = 'decks.months';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = getSetting(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const cachedDeckStats = () => readJson<Record<string, DeckStats>>(STATS_KEY, {});
export const cachedMonths = () => readJson<MonthDeck[]>(MONTHS_KEY, []);

/** Lets the UI breathe between chunks of work. */
const yieldToUi = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Reads sizes not seen before in small chunks (so the phone never freezes), then saves them. */
async function warmSizes(items: MediaItem[]): Promise<void> {
  let read = 0;
  for (const item of items) {
    if (isSizeKnown(item.platformId)) continue;
    sizeOf(item);
    read += 1;
    if (read % 20 === 0) await yieldToUi();
  }
  saveSizes();
}

async function sumSizes(items: MediaItem[]): Promise<number> {
  await warmSizes(items);
  return items.reduce((sum, item) => sum + sizeOf(item), 0);
}

async function statsFor(deck: DeckDef, allPhotos: MediaItem[]): Promise<DeckStats | null> {
  if (deck.kind === 'unsure') {
    const list = unsureItems();
    return { count: list.length, bytes: await sumSizes(list), reviewed: 0 };
  }
  if (deck.kind !== 'media') return null;
  const all = deck.id === 'all' ? allPhotos : ((await loadWholeDeck(deck.id)) ?? []);
  const decided = decidedSet();
  return { count: all.length, bytes: await sumSizes(all), reviewed: all.filter((i) => decided.has(i.platformId)).length };
}

/**
 * Recomputes every deck's count / size / progress and the month list, one deck at a time, calling
 * onUpdate after each so the screen fills in progressively. Results are cached for the next visit.
 */
export async function refreshDeckStats(
  onUpdate: (stats: Record<string, DeckStats>, months: MonthDeck[] | null) => void,
  isCancelled: () => boolean,
): Promise<void> {
  const stats = { ...cachedDeckStats() };
  // Let the screen finish opening before any heavy work.
  await new Promise((resolve) => setTimeout(resolve, 400));
  if (isCancelled()) return;
  const photos = await loadAllMedia(['photo'], { range: deckRange('all') ?? {} });
  for (const deck of BUILT_IN_DECKS) {
    if (isCancelled()) return;
    const result = await statsFor(deck, photos);
    if (!result) continue;
    stats[deck.id] = result;
    onUpdate({ ...stats }, null);
  }
  setSetting(STATS_KEY, JSON.stringify(stats));

  if (isCancelled()) return;
  const counts = new Map<string, number>();
  for (const p of photos) counts.set(monthKey(p.createdAt), (counts.get(monthKey(p.createdAt)) ?? 0) + 1);
  const months = [...counts.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([key, count]) => ({ id: `month:${key}`, key, count }));
  setSetting(MONTHS_KEY, JSON.stringify(months));
  onUpdate({ ...stats }, months);
}

/** "December 2026" for a 'YYYY-MM' key, in the current language. */
export function monthLabel(key: string): string {
  const [year, month] = key.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString(i18n.language, { month: 'long', year: 'numeric' });
}
