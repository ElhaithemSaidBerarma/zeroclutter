import { and, count, desc, eq, gte, lt } from 'drizzle-orm';

import type { DeckRange, Photo } from '@/services/media';

import { db } from '../client';
import { decisions, items, pendingDeletes, type Item } from '../schema';

/** Platform ids already decided (keep / delete / unsure), so decks can skip them. */
export function decidedPlatformIds(source: Item['source']): Set<string> {
  const rows = db
    .select({ platformId: items.platformId })
    .from(items)
    .innerJoin(decisions, eq(decisions.itemId, items.id))
    .where(eq(items.source, source))
    .all();
  return new Set(rows.flatMap((r) => (r.platformId ? [r.platformId] : [])));
}

/** How many items of this deck were decided before, for the "#023 / 412" counter. */
export function countDecidedInRange(source: Item['source'], range: DeckRange): number {
  const filters = [eq(items.source, source)];
  if (range.createdAfter !== undefined) filters.push(gte(items.createdAt, new Date(range.createdAfter)));
  if (range.createdBefore !== undefined) filters.push(lt(items.createdAt, new Date(range.createdBefore)));
  const row = db
    .select({ n: count() })
    .from(decisions)
    .innerJoin(items, eq(decisions.itemId, items.id))
    .where(and(...filters))
    .get();
  return row?.n ?? 0;
}

/** Items waiting in the bin. */
export function binCount(): number {
  return db.select({ n: count() }).from(pendingDeletes).where(eq(pendingDeletes.status, 'queued')).get()?.n ?? 0;
}

/** Photos marked "unsure", newest first: the Unsure deck (task 1.4). */
export function unsurePhotos(): Photo[] {
  const rows = db
    .select({ platformId: items.platformId, path: items.path, createdAt: items.createdAt, width: items.width, height: items.height })
    .from(items)
    .innerJoin(decisions, eq(decisions.itemId, items.id))
    .where(and(eq(items.source, 'photo'), eq(decisions.decision, 'unsure')))
    .orderBy(desc(items.createdAt))
    .all();
  return rows.flatMap((r) =>
    r.platformId && r.path
      ? [{ platformId: r.platformId, uri: r.path, createdAt: r.createdAt?.getTime() ?? 0, width: r.width ?? 0, height: r.height ?? 0 }]
      : [],
  );
}
