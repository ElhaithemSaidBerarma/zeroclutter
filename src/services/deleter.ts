// The ONLY place that removes anything from the phone. Called from the Bin's confirm button, once,
// with every queued item (CLAUDE.md safety rules). Everything goes to the system trash.
import { File } from 'expo-file-system';
import { deleteAssetsAsync } from 'expo-media-library/legacy';
import { Platform } from 'react-native';

import { isSkipTrash } from '@/db/queries/settings';
import type { Item } from '@/db/schema';

import { FileScanner } from '../../modules/file-scanner';

export type DeleteResult = 'deleted' | 'cancelled' | 'needsUpdate' | 'failed';

type Deletable = Pick<Item, 'source' | 'platformId'>;

/**
 * Moves the items to the phone's trash: photos/videos in one system dialog, then files (the Bin asks
 * for confirmation first). Files the system trash refuses are deleted.
 * Returns what was really removed; anything else stays in the bin.
 */
export async function trashItems<T extends Deletable>(items: T[]): Promise<{ result: DeleteResult; removed: T[] }> {
  const none = (result: DeleteResult) => ({ result, removed: [] as T[] });
  if (Platform.OS !== 'android') return none('failed'); // iPhone (deleteAssetsAsync) comes with the iOS build
  const media = items.filter((i) => i.source !== 'file' && i.platformId);
  const files = items.filter((i) => i.source === 'file' && i.platformId);
  if (!FileScanner || (files.length > 0 && typeof FileScanner.trashFiles !== 'function')) return none('needsUpdate');

  const skipTrash = isSkipTrash();
  const removed: T[] = [];
  try {
    if (media.length > 0) {
      const ids = (source: Item['source']) => media.flatMap((i) => (i.source === source ? [i.platformId!] : []));
      // "Skip the trash" (task 3.5): Android's delete dialog removes them for good, space comes back now.
      const allowed = skipTrash
        ? await deleteAssetsAsync([...ids('photo'), ...ids('video')])
        : await FileScanner.trashMedia(ids('photo'), ids('video'));
      if (!allowed) return none('cancelled');
      removed.push(...media);
    }
    if (files.length > 0) {
      const paths = files.map((f) => f.platformId!);
      // Builds before the fix threw for non-media files (APK, PDF...): the Bin already confirmed, so
      // delete them directly (All files access allows it).
      const outcome = skipTrash
        ? deleteDirectly(paths)
        : await FileScanner.trashFiles(paths).catch(() => deleteDirectly(paths));
      if (outcome.cancelled) return removed.length > 0 ? { result: 'deleted', removed } : none('cancelled');
      const gone = new Set([...outcome.trashed, ...outcome.deleted]);
      removed.push(...files.filter((f) => gone.has(f.platformId!)));
    }
  } catch {
    return removed.length > 0 ? { result: 'deleted', removed } : none('failed');
  }
  return removed.length > 0 ? { result: 'deleted', removed } : none('failed');
}

function deleteDirectly(paths: string[]) {
  const deleted: string[] = [];
  const failed: string[] = [];
  for (const path of paths) {
    try {
      new File(`file://${path}`).delete();
      deleted.push(path);
    } catch {
      failed.push(path);
    }
  }
  return { cancelled: false, trashed: [] as string[], deleted, failed };
}
