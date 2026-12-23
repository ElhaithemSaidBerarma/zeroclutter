// Photo/video library access. Screens call this, never expo-media-library directly.
import { File, Paths } from 'expo-file-system';
import { getPermissionsAsync, requestPermissionsAsync, type PermissionResponse } from 'expo-media-library';
import { getAssetsAsync, MediaType, SortBy } from 'expo-media-library/legacy';
import { Linking } from 'react-native';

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

// ---- Photo paging (task 1.3) ----
// The new expo-media-library API has no total count or file size, so paging uses the supported legacy API.

export const PAGE_SIZE = 200;

export type Photo = {
  platformId: string;
  uri: string;
  createdAt: number;
  width: number;
  height: number;
};

/** Creation-time window of a deck. `{}` = every photo. */
export type DeckRange = { createdAfter?: number; createdBefore?: number };

/** 'all' or 'month:YYYY-MM'. Other deck types come in later tasks. */
export function deckRange(deckId: string): DeckRange | null {
  if (deckId === 'all') return {};
  const match = /^month:(\d{4})-(\d{2})$/.exec(deckId);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  return { createdAfter: new Date(year, month, 1).getTime(), createdBefore: new Date(year, month + 1, 1).getTime() };
}

/** 'YYYY-MM' of a timestamp, used to group photos into month decks. */
export function monthKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** One page of photos, newest first. */
export async function loadPhotoPage(range: DeckRange, after?: string) {
  const page = await getAssetsAsync({
    first: PAGE_SIZE,
    after,
    mediaType: MediaType.photo,
    sortBy: [[SortBy.creationTime, false]],
    ...range,
  });
  return {
    photos: page.assets.map<Photo>((a) => ({
      platformId: a.id,
      uri: a.uri,
      createdAt: a.creationTime,
      width: a.width,
      height: a.height,
    })),
    endCursor: page.endCursor,
    hasNextPage: page.hasNextPage,
    totalCount: page.totalCount,
  };
}

/** File size in bytes, or null if it can't be read. Cheap (one stat), call only for visible cards. */
export function fileSize(uri: string): number | null {
  try {
    return new File(uri).size;
  } catch {
    return null;
  }
}

/** Number of photos in a deck window (one cheap query, no pages). */
export async function countPhotos(range: DeckRange): Promise<number> {
  const page = await getAssetsAsync({ first: 1, mediaType: MediaType.photo, ...range });
  return page.totalCount;
}

/** Phone storage in bytes. */
export function storageInfo(): { total: number; available: number; used: number } {
  const total = Paths.totalDiskSpace;
  const available = Paths.availableDiskSpace;
  return { total, available, used: Math.max(total - available, 0) };
}
