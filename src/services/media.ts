// Photo/video library access. Screens call this, never expo-media-library directly.
import { File, Paths } from 'expo-file-system';
import { getPermissionsAsync, requestPermissionsAsync, type PermissionResponse } from 'expo-media-library';
import { getAlbumsAsync, getAssetInfoAsync, getAssetsAsync, MediaType, SortBy } from 'expo-media-library/legacy';
import { Linking, Platform } from 'react-native';

export type MediaAccess = 'all' | 'limited' | 'denied' | 'undetermined';

function toAccess(response: PermissionResponse): MediaAccess {
  if (response.granted) return response.accessPrivileges === 'limited' ? 'limited' : 'all';
  return response.canAskAgain && response.status === 'undetermined' ? 'undetermined' : 'denied';
}

export async function getMediaAccess(): Promise<MediaAccess> {
  return toAccess(await getPermissionsAsync(false, ['photo', 'video']));
}

/**
 * Shows the system permission dialog.
 * photosOnly: ask for photos without videos ("Choose photos only" in the design).
 * On Android 14+ and iOS the dialog itself also offers "select photos" (limited access).
 */
export async function requestMediaAccess(photosOnly = false): Promise<MediaAccess> {
  return toAccess(await requestPermissionsAsync(false, photosOnly ? ['photo'] : ['photo', 'video']));
}

/** Opens this app's page in the phone's Settings, to turn access back on. */
export function openAppSettings(): Promise<void> {
  return Linking.openSettings();
}

// ---- Photo / video paging (tasks 1.3, 2.1) ----
// The new expo-media-library API has no total count or file size, so paging uses the supported legacy API.

export const PAGE_SIZE = 200;

export type MediaKind = 'photo' | 'video';

/** Extra details of a file card (Files deck, task 3.2). */
export type FileMeta = { name: string; size: number; mime: string | null; sourceApp: string; ext: string };

export type MediaItem = {
  /** 'file' only in the Files deck: platformId is then the file path. */
  kind: MediaKind | 'file';
  platformId: string;
  uri: string;
  createdAt: number;
  width: number;
  height: number;
  /** Seconds, videos only. */
  durationS: number | null;
  file?: FileMeta;
};

/** Creation-time window of a deck. `{}` = everything. */
export type DeckRange = { createdAfter?: number; createdBefore?: number };

/** What a deck id means. */
export type DeckSpec = { kind: MediaKind; range: DeckRange } | { kind: 'unsure' };

/** 'all' or 'month:YYYY-MM' (photos). Used by parseDeck and Home. */
export function deckRange(deckId: string): DeckRange | null {
  if (deckId === 'all') return {};
  const match = /^month:(\d{4})-(\d{2})$/.exec(deckId);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  return { createdAfter: new Date(year, month, 1).getTime(), createdBefore: new Date(year, month + 1, 1).getTime() };
}

/**
 * Deck ids so far: 'all', 'month:YYYY-MM' (photos), 'videos', 'videos:month:YYYY-MM', 'unsure'.
 * The full deck engine comes in task 2.2.
 */
export function parseDeck(deckId: string): DeckSpec | null {
  if (deckId === 'unsure') return { kind: 'unsure' };
  if (deckId === 'videos') return { kind: 'video', range: {} };
  if (deckId.startsWith('videos:')) {
    const range = deckRange(deckId.slice('videos:'.length));
    return range ? { kind: 'video', range } : null;
  }
  const range = deckRange(deckId);
  return range ? { kind: 'photo', range } : null;
}

/** 'YYYY-MM' of a timestamp, used to group items into month decks. */
export function monthKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

type PageQuery = { kinds: MediaKind[]; range?: DeckRange; albumId?: string; after?: string };

async function fetchPage({ kinds, range, albumId, after }: PageQuery) {
  const page = await getAssetsAsync({
    first: PAGE_SIZE,
    after,
    album: albumId,
    mediaType: kinds.map((k) => (k === 'video' ? MediaType.video : MediaType.photo)),
    sortBy: [[SortBy.creationTime, false]],
    ...range,
  });
  return {
    items: page.assets.map<MediaItem>((a) => {
      const kind: MediaKind = a.mediaType === MediaType.video ? 'video' : 'photo';
      return {
        kind,
        platformId: a.id,
        uri: a.uri,
        createdAt: a.creationTime,
        width: a.width,
        height: a.height,
        durationS: kind === 'video' ? a.duration : null,
      };
    }),
    endCursor: page.endCursor,
    hasNextPage: page.hasNextPage,
    totalCount: page.totalCount,
  };
}

/** One page of photos or videos, newest first. */
export function loadMediaPage(kind: MediaKind, range: DeckRange, after?: string) {
  return fetchPage({ kinds: [kind], range, after });
}

/** Every item of these kinds (optionally one album / time window), newest first. Pages internally. */
export async function loadAllMedia(kinds: MediaKind[], options: { range?: DeckRange; albumId?: string } = {}) {
  const all: MediaItem[] = [];
  let after: string | undefined;
  for (;;) {
    const page = await fetchPage({ kinds, ...options, after });
    all.push(...page.items);
    if (!page.hasNextPage) return all;
    after = page.endCursor;
  }
}

/** Ids of albums whose title matches, e.g. /screenshot/i (a phone can have several). */
export async function findAlbumIds(pattern: RegExp): Promise<string[]> {
  // iPhone keeps Screenshots as a "smart album", only listed when asked for (task 3.4).
  const albums = await getAlbumsAsync({ includeSmartAlbums: Platform.OS === 'ios' });
  return albums.filter((a) => pattern.test(a.title)).map((a) => a.id);
}

/** File size in bytes, or null if it can't be read. Cheap (one stat), call only for visible cards. */
export function fileSize(uri: string): number | null {
  try {
    return new File(uri).size;
  } catch {
    return null;
  }
}

/** Number of photos or videos in a deck window (one cheap query, no pages). */
export async function countMedia(kind: MediaKind, range: DeckRange): Promise<number> {
  const page = await getAssetsAsync({
    first: 1,
    mediaType: kind === 'video' ? MediaType.video : MediaType.photo,
    ...range,
  });
  return page.totalCount;
}

/** Phone storage in bytes. */
export function storageInfo(): { total: number; available: number; used: number } {
  const total = Paths.totalDiskSpace;
  const available = Paths.availableDiskSpace;
  return { total, available, used: Math.max(total - available, 0) };
}

/**
 * Size of a media item on any platform. Android: one stat of the file path. iPhone: uris are ph://, so
 * the file is located first (slower; callers cache the result).
 */
export async function mediaSize(item: { platformId: string; uri: string }): Promise<number> {
  if (Platform.OS !== 'ios') return fileSize(item.uri) ?? 0;
  try {
    const info = await getAssetInfoAsync(item.platformId, { shouldDownloadFromNetwork: false });
    return info.localUri ? (fileSize(info.localUri) ?? 0) : 0;
  } catch {
    return 0;
  }
}
