// The ONLY place that removes anything from the phone. Called from the Bin's confirm button, once,
// with every queued item (CLAUDE.md safety rules). Everything goes to the system trash.
import { Platform } from 'react-native';

import type { Item } from '@/db/schema';

import { FileScanner } from '../../modules/file-scanner';

export type DeleteResult = 'deleted' | 'cancelled' | 'needsUpdate' | 'failed';

type Deletable = Pick<Item, 'source' | 'platformId'>;

/**
 * Moves the items to the phone's trash: photos/videos in one system dialog, files in a second one
 * (only when the bin holds both). Files Android does not index are deleted, after that dialog.
 * Returns what was really removed; anything else stays in the bin.
 */
export async function trashItems<T extends Deletable>(items: T[]): Promise<{ result: DeleteResult; removed: T[] }> {
  const none = (result: DeleteResult) => ({ result, removed: [] as T[] });
  if (Platform.OS !== 'android') return none('failed'); // iPhone (deleteAssetsAsync) comes with the iOS build
  const media = items.filter((i) => i.source !== 'file' && i.platformId);
  const files = items.filter((i) => i.source === 'file' && i.platformId);
  if (!FileScanner || (files.length > 0 && typeof FileScanner.trashFiles !== 'function')) return none('needsUpdate');

  const removed: T[] = [];
  try {
    if (media.length > 0) {
      const ids = (source: Item['source']) => media.flatMap((i) => (i.source === source ? [i.platformId!] : []));
      const allowed = await FileScanner.trashMedia(ids('photo'), ids('video'));
      if (!allowed) return none('cancelled');
      removed.push(...media);
    }
    if (files.length > 0) {
      const outcome = await FileScanner.trashFiles(files.map((f) => f.platformId!));
      if (outcome.cancelled) return removed.length > 0 ? { result: 'deleted', removed } : none('cancelled');
      const gone = new Set([...outcome.trashed, ...outcome.deleted]);
      removed.push(...files.filter((f) => gone.has(f.platformId!)));
    }
  } catch {
    return removed.length > 0 ? { result: 'deleted', removed } : none('failed');
  }
  return removed.length > 0 ? { result: 'deleted', removed } : none('failed');
}
