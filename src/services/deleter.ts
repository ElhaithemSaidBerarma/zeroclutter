// The ONLY place that removes anything from the phone. Called from the Bin's confirm button, once,
// with every queued item (CLAUDE.md safety rules). Everything goes to the system trash.
import { Platform } from 'react-native';

import type { Item } from '@/db/schema';

import { FileScanner } from '../../modules/file-scanner';

export type DeleteResult = 'deleted' | 'cancelled' | 'needsUpdate' | 'failed';

/** Moves the items to the phone's trash in one system dialog. */
export async function trashItems(items: Pick<Item, 'source' | 'platformId'>[]): Promise<DeleteResult> {
  if (Platform.OS !== 'android') return 'failed'; // iPhone (deleteAssetsAsync) comes with the iOS build
  if (!FileScanner) return 'needsUpdate'; // installed dev build predates the native helper
  const ids = (source: Item['source']) => items.flatMap((i) => (i.source === source && i.platformId ? [i.platformId] : []));
  try {
    const allowed = await FileScanner.trashMedia(ids('photo'), ids('video'));
    return allowed ? 'deleted' : 'cancelled';
  } catch {
    return 'failed';
  }
}
