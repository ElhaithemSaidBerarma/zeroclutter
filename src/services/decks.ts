// Deck engine (task 2.2). A deck = a filter + a sort over the phone's media. Built-in decks live here in
// code; the `decks` table stays for custom decks later. Screens use createDeckLoader / refreshDeckStats.
import { Image } from 'expo-image';

import { FileScanner } from '../../modules/file-scanner';
import { audioDirs, defaultFileDirs, hasAllFilesAccess, listFiles } from './files';

import type { IconName } from '@/components/Icon';
import { countDecidedInRange, decidedPlatformIds, unsureItems } from '@/db/queries/decks';
import { getCardOrder, getSetting, setSetting } from '@/db/queries/settings';
import type { ColorToken } from '@/theme/tokens';
import { orderItems, type CardOrder } from '@/utils/cardOrder';

import { blurryItems, duplicateGroups, duplicatesCached, scoringDone } from './photoScores';
import { isSizeKnown, rememberSize, saveSizes, sizeOf } from './sizeCache';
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
import { formatDateParts } from '@/utils/format';

export type DeckKind = 'media' | 'unsure' | 'files' | 'soon' | 'pro';

export type DeckDef = {
  id: string;
  label:
    | 'decks.allPhotos'
    | 'decks.screenshots'
    | 'decks.bigVideos'
    | 'decks.whatsapp'
    | 'decks.unsure'
    | 'decks.files'
    | 'decks.audio'
    | 'decks.random'
    | 'decks.duplicates'
    | 'decks.blurry';
  icon: IconName;
  tint: string;
  iconColor: ColorToken;
  bar: string;
  kind: DeckKind;
  wide?: boolean;
  /** Pro deck that is built (tasks 6.5 / 6.6): opens for Pro users, others see the paywall. */
  ready?: boolean;
};

/** Order of the Decks screen grid (design: decks, plus All photos and Unsure). */
export const BUILT_IN_DECKS: DeckDef[] = [
  {
    id: 'all',
    label: 'decks.allPhotos',
    icon: 'photo_library',
    tint: 'bg-primary-container',
    iconColor: 'on-primary-container',
    bar: 'bg-keep',
    kind: 'media',
  },
  {
    id: 'screenshots',
    label: 'decks.screenshots',
    icon: 'screenshot_monitor',
    tint: 'bg-primary-container',
    iconColor: 'on-primary-container',
    bar: 'bg-keep',
    kind: 'media',
  },
  {
    id: 'big-videos',
    label: 'decks.bigVideos',
    icon: 'videocam',
    tint: 'bg-delete-container',
    iconColor: 'on-delete-container',
    bar: 'bg-delete',
    kind: 'media',
  },
  {
    id: 'whatsapp',
    label: 'decks.whatsapp',
    icon: 'chat',
    tint: 'bg-primary-container',
    iconColor: 'on-primary-container',
    bar: 'bg-keep',
    kind: 'media',
  },
  {
    id: 'unsure',
    label: 'decks.unsure',
    icon: 'question_mark',
    tint: 'bg-unsure-container',
    iconColor: 'on-unsure-container',
    bar: 'bg-unsure',
    kind: 'unsure',
  },
  {
    id: 'files',
    label: 'decks.files',
    icon: 'folder',
    tint: 'bg-unsure-container',
    iconColor: 'on-unsure-container',
    bar: 'bg-unsure',
    kind: 'files',
  },
  {
    id: 'duplicates',
    label: 'decks.duplicates',
    icon: 'content_copy',
    tint: 'bg-surface-container',
    iconColor: 'on-surface',
    bar: 'bg-unsure',
    kind: 'pro',
    ready: true,
  },
  {
    id: 'blurry',
    label: 'decks.blurry',
    icon: 'blur_on',
    tint: 'bg-surface-container',
    iconColor: 'on-surface',
    bar: 'bg-unsure',
    kind: 'pro',
    ready: true,
  },
  {
    id: 'audio',
    label: 'decks.audio',
    icon: 'music_note',
    tint: 'bg-primary-container',
    iconColor: 'on-primary-container',
    bar: 'bg-keep',
    kind: 'files',
    wide: true,
  },
  {
    // Task 4.9: random photos and videos from the whole phone, a new order every time it opens.
    id: 'random',
    label: 'decks.random',
    icon: 'shuffle',
    tint: 'bg-primary-container',
    iconColor: 'on-primary-container',
    bar: 'bg-keep',
    kind: 'media',
    wide: true,
  },
];

const SCREENSHOTS = /screen.?shot/i;
const WHATSAPP = /whatsapp/i;

// Whole-deck lists stay in memory for a while, so a deck prepared in the background opens instantly.
// Decided items are filtered out when a deck opens, so a slightly old list is still correct.
const WHOLE_DECK_TTL_MS = 10 * 60_000;
const wholeDeckCache = new Map<string, { items: MediaItem[]; at: number }>();

async function loadWholeDeck(deckId: string): Promise<MediaItem[] | null> {
  const hit = wholeDeckCache.get(deckId);
  if (hit && Date.now() - hit.at < WHOLE_DECK_TTL_MS) return hit.items;
  const items = await loadWholeDeckFresh(deckId);
  if (items) wholeDeckCache.set(deckId, { items, at: Date.now() });
  return items;
}

/** Everything in a deck that needs the whole list up front (album or size sorted decks). */
async function loadWholeDeckFresh(deckId: string): Promise<MediaItem[] | null> {
  if (deckId === 'random') return loadAllMedia(['photo', 'video']);
  if (deckId.startsWith('folder:')) return loadFolder(deckId.slice('folder:'.length));
  if (isFilesDeck(deckId)) return loadFiles(fileTypeOfDeck(deckId));
  if (deckId === 'screenshots' || deckId === 'whatsapp') {
    const albums = await findAlbumIds(deckId === 'screenshots' ? SCREENSHOTS : WHATSAPP);
    const kinds: MediaKind[] = deckId === 'whatsapp' ? ['photo', 'video'] : ['photo'];
    const lists = await Promise.all(albums.map((albumId) => loadAllMedia(kinds, { albumId })));
    return lists.flat().sort((a, b) => b.createdAt - a.createdAt);
  }
  if (deckId === 'big-videos') {
    const sorted = await videosBySizeNative();
    if (sorted) return sorted;
    const videos = await loadAllMedia(['video']);
    await warmSizes(videos);
    return videos.sort((a, b) => sizeOf(b) - sizeOf(a));
  }
  return null;
}

/** Videos biggest first straight from Android's media index (new builds only); null if unavailable. */
async function videosBySizeNative(): Promise<MediaItem[] | null> {
  if (typeof FileScanner?.listMediaBySize !== 'function') return null;
  const items: MediaItem[] = [];
  for (let offset = 0; ; offset += 1000) {
    const page = await FileScanner.listMediaBySize('video', offset, 1000);
    for (const v of page.items) {
      rememberSize(v.id, v.size);
      items.push({
        kind: 'video',
        platformId: v.id,
        uri: v.uri,
        createdAt: v.createdAt,
        width: v.width,
        height: v.height,
        durationS: v.durationS,
      });
    }
    if (page.items.length < 1000) break;
  }
  saveSizes();
  return items;
}

// ---- Files deck (task 3.2) ----

/** Filter chips of the Files deck. Audio has its own deck (owner, 2026-12-23). */
export const FILE_TYPES = ['pdf', 'apk', 'zip', 'doc', 'other'] as const;
export type FileType = (typeof FILE_TYPES)[number] | 'audio';
const FILE_EXTENSIONS: Record<Exclude<FileType, 'other'>, string[]> = {
  audio: ['mp3', 'm4a', 'aac', 'ogg', 'opus', 'wav', 'flac', 'amr', '3ga', 'wma', 'mid', 'midi'],
  pdf: ['pdf'],
  apk: ['apk', 'xapk', 'apks', 'apkm'],
  zip: ['zip', 'rar', '7z', 'tar', 'gz', 'tgz'],
  doc: ['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp', 'txt', 'csv', 'rtf', 'epub'],
};
// Photos and videos have their own decks; the Files deck leaves them out so nothing shows twice.
const MEDIA_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'gif',
  'webp',
  'heic',
  'heif',
  'bmp',
  'dng',
  'mp4',
  'mkv',
  'mov',
  '3gp',
  'webm',
  'avi',
  'm4v',
]);

/** Decks built from files on disk (need All files access): files, files:<type>, audio. */
export const isFilesDeck = (deckId: string) =>
  deckId === 'files' || deckId.startsWith('files:') || deckId === 'audio' || deckId.startsWith('folder:');

/** "Swipe this folder" from the storage map (task 3.3): every file in that folder, biggest first. */
export const folderDeckId = (path: string) => `folder:${path}`;
export const fileTypeOfDeck = (deckId: string): FileType | undefined =>
  deckId === 'audio' ? 'audio' : FILE_TYPES.find((type) => deckId === `files:${type}`);

export function fileTypeOf(ext: string): FileType {
  for (const type of ['pdf', 'apk', 'zip', 'doc', 'audio'] as const)
    if (FILE_EXTENSIONS[type].includes(ext)) return type;
  return 'other';
}

export const extOf = (name: string) => (name.includes('.') ? name.slice(name.lastIndexOf('.') + 1).toLowerCase() : '');

/** A file as a card. platformId is the path (unique per file). */
export function fileItem(f: {
  name: string;
  path: string;
  size: number;
  mime: string | null;
  modified: number;
  sourceApp: string;
}): MediaItem {
  return {
    kind: 'file',
    platformId: f.path,
    uri: `file://${f.path}`,
    createdAt: f.modified,
    width: 0,
    height: 0,
    durationS: null,
    file: { name: f.name, size: f.size, mime: f.mime, sourceApp: f.sourceApp, ext: extOf(f.name) },
  };
}

/** Files in the usual clutter folders, biggest first. [] without All files access. */
async function loadFiles(type?: FileType): Promise<MediaItem[]> {
  if (!hasAllFilesAccess()) return [];
  const dirs = type === 'audio' ? audioDirs() : defaultFileDirs();
  const { files } = await listFiles(dirs, { limit: 100_000 });
  return files
    .filter((f) => !MEDIA_EXTENSIONS.has(extOf(f.name)))
    .filter((f) => {
      const fileType = fileTypeOf(extOf(f.name));
      return type ? fileType === type : fileType !== 'audio'; // audio only in its own deck
    })
    .map(fileItem);
}

async function loadFolder(path: string): Promise<MediaItem[]> {
  if (!hasAllFilesAccess()) return [];
  const { files } = await listFiles([path], { limit: 100_000 });
  return files.map(fileItem);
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

export function decidedSet(): Set<string> {
  const set = decidedPlatformIds('photo');
  for (const id of decidedPlatformIds('video')) set.add(id);
  for (const id of decidedPlatformIds('file')) set.add(id);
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
        const order = getCardOrder();
        if (order === 'biggest') await warmSizes(unsureItems());
        const list = orderItems(unsureItems(), order, sizeOf);
        loader.total = list.length;
        return list;
      },
    };
    return loader;
  }

  // Random is always shuffled; Blurry stays blurriest first.
  const order: CardOrder = deckId === 'random' ? 'random' : deckId === 'blurry' ? 'default' : getCardOrder();
  const wholeLoader = (getAll: () => Promise<MediaItem[]>): DeckLoader => {
    let queue: MediaItem[] | null = null;
    const loader: DeckLoader = {
      total: 0,
      decidedBefore: 0,
      hasMore: () => queue === null || queue.length > 0,
      next: async () => {
        if (queue === null) {
          const all = await getAll();
          const decided = decidedSet();
          const fresh = all.filter((i) => !decided.has(i.platformId));
          if (order === 'biggest') await warmSizes(fresh);
          queue = orderItems(fresh, order, sizeOf);
          loader.total = all.length;
          loader.decidedBefore = all.length - fresh.length;
        }
        return queue.splice(0, PAGE_SIZE);
      },
    };
    return loader;
  };

  if (deckId === 'blurry') {
    return wholeLoader(async () =>
      blurryItems().map((p) => {
        rememberSize(p.platformId, p.sizeBytes);
        return {
          kind: 'photo' as const,
          platformId: p.platformId,
          uri: p.uri,
          createdAt: p.createdAt,
          width: p.width,
          height: p.height,
          durationS: null,
        };
      }),
    );
  }

  if (
    deckId === 'screenshots' ||
    deckId === 'whatsapp' ||
    deckId === 'big-videos' ||
    deckId === 'random' ||
    isFilesDeck(deckId)
  ) {
    return wholeLoader(async () => (await loadWholeDeck(deckId)) ?? []);
  }

  const spec = parseDeck(deckId);
  if (!spec || spec.kind === 'unsure') return null;
  const { kind, range } = spec;
  // Month / all decks page newest first; any other order needs the whole range up front (task 4.9).
  if (order !== 'default' && order !== 'newest') return wholeLoader(() => loadAllMedia([kind], { range }));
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
  if (deck.kind === 'files' && !hasAllFilesAccess()) return null;
  if (deck.id === 'blurry') {
    const decided = decidedSet();
    const list = blurryItems().filter((p) => !decided.has(p.platformId));
    if (!list.length && !scoringDone()) return null; // still checking: no "0 items" yet
    return { count: list.length, bytes: list.reduce((s, p) => s + p.sizeBytes, 0), reviewed: 0 };
  }
  if (deck.id === 'duplicates') {
    // Only from the cached groups: building them here froze the Decks screen (owner, 2026-12-29).
    if (!duplicatesCached()) return null;
    const groups = duplicateGroups(decidedSet());
    return {
      count: groups.reduce((s, g) => s + g.photos.length, 0),
      bytes: groups.reduce((s, g) => s + g.bytesToFree, 0),
      reviewed: 0,
    };
  }
  if (deck.kind !== 'media' && deck.kind !== 'files') return null;
  const all = deck.id === 'all' ? allPhotos : ((await loadWholeDeck(deck.id)) ?? []);
  const decided = decidedSet();
  return {
    count: all.length,
    bytes: await sumSizes(all),
    reviewed: all.filter((i) => decided.has(i.platformId)).length,
  };
}

type StatsListener = (stats: Record<string, DeckStats>, months: MonthDeck[] | null) => void;
const listeners = new Set<StatsListener>();
let running: Promise<void> | null = null;
let lastRun = 0;

/**
 * Recomputes every deck's count / size / progress and the month list in the background, and keeps the
 * whole-deck lists and file sizes warm so decks open instantly. Only one run at a time: later callers
 * just listen. Skipped if the last run is younger than minAgeMs. Returns an unsubscribe function.
 */
export function refreshDeckStats(onUpdate?: StatsListener, minAgeMs = 30_000): () => void {
  if (onUpdate) listeners.add(onUpdate);
  if (!running && Date.now() - lastRun > minAgeMs) {
    running = runRefresh()
      .catch(() => {})
      .finally(() => {
        running = null;
        lastRun = Date.now();
      });
  }
  return () => {
    if (onUpdate) listeners.delete(onUpdate);
  };
}

/** Duplicates and Blurry numbers only. Cheap: Blurry is one query, Duplicates uses groups that are ready. */
export async function refreshScoredDecks(): Promise<void> {
  const stats = { ...cachedDeckStats() };
  for (const deck of BUILT_IN_DECKS) {
    const result = deck.kind === 'pro' ? await statsFor(deck, []) : null;
    if (result) stats[deck.id] = result;
  }
  setSetting(STATS_KEY, JSON.stringify(stats));
  listeners.forEach((listener) => listener({ ...stats }, null));
}

async function runRefresh(): Promise<void> {
  const notify = (stats: Record<string, DeckStats>, months: MonthDeck[] | null) =>
    listeners.forEach((listener) => listener({ ...stats }, months));
  const stats = { ...cachedDeckStats() };
  // Let the current screen finish opening before any heavy work.
  await new Promise((resolve) => setTimeout(resolve, 400));
  const photos = await loadAllMedia(['photo'], { range: deckRange('all') ?? {} });
  for (const deck of BUILT_IN_DECKS) {
    const result = await statsFor(deck, photos);
    if (!result) continue;
    stats[deck.id] = result;
    notify(stats, null);
  }
  setSetting(STATS_KEY, JSON.stringify(stats));

  const counts = new Map<string, number>();
  for (const p of photos) counts.set(monthKey(p.createdAt), (counts.get(monthKey(p.createdAt)) ?? 0) + 1);
  const months = [...counts.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([key, count]) => ({ id: `month:${key}`, key, count }));
  setSetting(MONTHS_KEY, JSON.stringify(months));
  notify(stats, months);

  // Decode the first cards of each deck ahead of time.
  const decided = decidedSet();
  const firstOf = (list: MediaItem[]) =>
    list
      .filter((i) => i.kind !== 'file' && !decided.has(i.platformId))
      .slice(0, 3)
      .map((i) => i.uri);
  const lists = [photos, ...[...wholeDeckCache.values()].map((entry) => entry.items)];
  Image.prefetch(lists.flatMap(firstOf)).catch(() => {});
}

/** "December 2026" for a 'YYYY-MM' key, in the current language. */
export function monthLabel(key: string): string {
  const [year, month] = key.split('-').map(Number);
  return formatDateParts(new Date(year, month - 1, 1), { month: 'long', year: 'numeric' });
}
