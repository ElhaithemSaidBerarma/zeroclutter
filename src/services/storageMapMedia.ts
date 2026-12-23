// iPhone storage map (task 3.4): Apple only lets apps see the photo library, so the map shows photos,
// videos and screenshots, each split by month. Same FolderNode shape as the Android folder tree, so
// the Map screen and Treemap are shared. Not tested on an iPhone yet (owner: test in Phase 5).
import { findAlbumIds, loadAllMedia, mediaSize, monthKey, type MediaItem } from './media';
import { isSizeKnown, rememberSize, saveSizes, sizeOf } from './sizeCache';
import type { FolderNode } from './storageMap';

export const MEDIA_ROOT = 'media';

export type MediaNode = FolderNode & { deckId?: string; items?: MediaItem[] };

let cached: { tree: MediaNode; at: number } | null = null;

const yieldToUi = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Sizes for items not known yet, a few at a time so the screen stays responsive. */
async function warm(items: MediaItem[], onProgress: (done: number) => void) {
  let done = 0;
  for (const item of items) {
    if (!isSizeKnown(item.platformId)) rememberSize(item.platformId, await mediaSize(item));
    done += 1;
    if (done % 25 === 0) {
      onProgress(done);
      await yieldToUi();
    }
  }
  saveSizes();
}

function group(
  path: string,
  name: string,
  items: MediaItem[],
  deckId: string,
  monthDeck: (key: string) => string,
): MediaNode {
  const months = new Map<string, MediaItem[]>();
  for (const item of items) {
    const key = monthKey(item.createdAt);
    months.set(key, [...(months.get(key) ?? []), item]);
  }
  const children: MediaNode[] = [...months.entries()].map(([key, list]) => {
    const bytes = list.reduce((sum, i) => sum + sizeOf(i), 0);
    return {
      path: `${path}/${key}`,
      name: key,
      bytes,
      fileCount: list.length,
      children: [],
      ownBytes: bytes,
      deckId: monthDeck(key),
      items: list,
    };
  });
  children.sort((a, b) => b.bytes - a.bytes);
  const bytes = children.reduce((sum, c) => sum + c.bytes, 0);
  return { path, name, bytes, fileCount: items.length, children, ownBytes: 0, deckId, items };
}

/** Photo library as a tree: Photos / Videos / Screenshots → months. */
export async function buildMediaTree(onProgress: (done: number) => void = () => {}): Promise<MediaNode> {
  const all = await loadAllMedia(['photo', 'video']);
  await warm(all, onProgress);
  const screenshotAlbums = await findAlbumIds(/screen.?shot/i);
  const screenshotIds = new Set(
    (await Promise.all(screenshotAlbums.map((albumId) => loadAllMedia(['photo'], { albumId }))))
      .flat()
      .map((i) => i.platformId),
  );
  const photos = all.filter((i) => i.kind === 'photo' && !screenshotIds.has(i.platformId));
  const videos = all.filter((i) => i.kind === 'video');
  const shots = all.filter((i) => screenshotIds.has(i.platformId));
  const children = [
    group(`${MEDIA_ROOT}/photos`, 'photos', photos, 'all', (key) => `month:${key}`),
    group(`${MEDIA_ROOT}/videos`, 'videos', videos, 'videos', (key) => `videos:month:${key}`),
    group(`${MEDIA_ROOT}/screenshots`, 'screenshots', shots, 'screenshots', () => 'screenshots'),
  ]
    .filter((n) => n.fileCount > 0)
    .sort((a, b) => b.bytes - a.bytes);
  const bytes = children.reduce((sum, c) => sum + c.bytes, 0);
  const tree: MediaNode = { path: MEDIA_ROOT, name: '', bytes, fileCount: all.length, children, ownBytes: 0 };
  cached = { tree, at: Date.now() };
  return tree;
}

export const cachedMediaTree = () => cached?.tree ?? null;
export const mediaTreeAge = () => cached?.at ?? null;

/** Biggest items of a node, for the bottom sheet. */
export function biggestItems(node: MediaNode, count = 4): MediaItem[] {
  return [...(node.items ?? [])].sort((a, b) => sizeOf(b) - sizeOf(a)).slice(0, count);
}
