import { and, eq } from 'drizzle-orm';

import { db } from '../client';
import { items, type Item, type NewItem } from '../schema';

/** Insert a scanned item, or update it if the same source + platform id already exists. Returns its id. */
export function upsertItem(item: NewItem): number {
  const row = db
    .insert(items)
    .values(item)
    .onConflictDoUpdate({ target: [items.source, items.platformId], set: item })
    .returning({ id: items.id })
    .get();
  return row.id;
}

export function getItem(id: number): Item | undefined {
  return db.select().from(items).where(eq(items.id, id)).get();
}

export function findItemByPlatformId(source: Item['source'], platformId: string): Item | undefined {
  return db
    .select()
    .from(items)
    .where(and(eq(items.source, source), eq(items.platformId, platformId)))
    .get();
}
