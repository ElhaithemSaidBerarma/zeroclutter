import { and, desc, eq, inArray } from 'drizzle-orm';

import { db } from '../client';
import { decisions, items, pendingDeletes, sessions, type Item } from '../schema';
import { countFreed } from './streak';

export type BinItem = Pick<Item, 'id' | 'source' | 'platformId' | 'path' | 'sizeBytes'>;

/** Everything waiting in the bin, newest swipe first. */
export function getBinItems(): BinItem[] {
  return db
    .select({
      id: items.id,
      source: items.source,
      platformId: items.platformId,
      path: items.path,
      sizeBytes: items.sizeBytes,
    })
    .from(pendingDeletes)
    .innerJoin(items, eq(pendingDeletes.itemId, items.id))
    .where(eq(pendingDeletes.status, 'queued'))
    .orderBy(desc(pendingDeletes.queuedAt))
    .all();
}

/** Tap to restore: the item leaves the bin and is undecided again, so it comes back in its deck. */
export function restoreFromBin(itemId: number): void {
  db.transaction((tx) => {
    tx.delete(pendingDeletes).where(eq(pendingDeletes.itemId, itemId)).run();
    tx.delete(decisions)
      .where(and(eq(decisions.itemId, itemId), eq(decisions.decision, 'delete')))
      .run();
  });
}

/** After the system confirmed the move to trash: mark the items deleted and record the session. */
export function markDeleted(deleted: BinItem[]): void {
  if (deleted.length === 0) return;
  const bytes = deleted.reduce((sum, i) => sum + i.sizeBytes, 0);
  db.transaction((tx) => {
    tx.update(pendingDeletes)
      .set({ status: 'deleted' })
      .where(
        inArray(
          pendingDeletes.itemId,
          deleted.map((i) => i.id),
        ),
      )
      .run();
    tx.insert(sessions)
      .values({ startedAt: new Date(), endedAt: new Date(), deletedCount: deleted.length, bytesFreed: bytes })
      .run();
  });
  countFreed(bytes); // garden daily goal: 100 MB freed (task 4.3)
}
