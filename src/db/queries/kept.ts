// Kept items screen (task 4.8): everything swiped right that is still on the phone.
import { and, desc, eq, isNull, ne, or } from 'drizzle-orm';

import { db } from '../client';
import { decisions, items, pendingDeletes, type Item } from '../schema';

export type KeptItem = Pick<Item, 'id' | 'source' | 'platformId' | 'path' | 'sizeBytes'> & { decidedAt: Date };

/** Newest keep first. */
export function getKeptItems(): KeptItem[] {
  return db
    .select({
      id: items.id,
      source: items.source,
      platformId: items.platformId,
      path: items.path,
      sizeBytes: items.sizeBytes,
      decidedAt: decisions.decidedAt,
    })
    .from(decisions)
    .innerJoin(items, eq(decisions.itemId, items.id))
    .leftJoin(pendingDeletes, eq(pendingDeletes.itemId, items.id))
    .where(and(eq(decisions.decision, 'keep'), or(isNull(pendingDeletes.status), ne(pendingDeletes.status, 'deleted'))))
    .orderBy(desc(decisions.decidedAt))
    .all();
}

/** "Review again": forget the keep, so the item comes back in its deck. */
export function reviewAgain(itemId: number): void {
  db.delete(decisions)
    .where(and(eq(decisions.itemId, itemId), eq(decisions.decision, 'keep')))
    .run();
}

/** Developer switch: make every keep look this many days old, to test "show kept again". */
export function devAgeKeeps(days: number): void {
  db.update(decisions)
    .set({ decidedAt: new Date(Date.now() - days * 86_400_000) })
    .where(eq(decisions.decision, 'keep'))
    .run();
}
