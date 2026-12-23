import { and, count, desc, eq, gte, inArray, isNull, lt, ne, or, sum } from 'drizzle-orm';

import type { DeckRange, MediaItem } from '@/services/media';

import { db } from '../client';
import { decisions, items, pendingDeletes, sessions, type Item } from '../schema';
import { keepCutoff } from './settings';

/** Platform ids already decided (keep / delete / unsure), so decks can skip them. */
/** Task 4.8: keeps older than the "show kept again" setting count as undecided again. */
function notExpiredKeep() {
  const cutoff = keepCutoff();
  return cutoff ? or(ne(decisions.decision, 'keep'), gte(decisions.decidedAt, cutoff)) : undefined;
}

export function decidedPlatformIds(source: Item['source']): Set<string> {
  const rows = db
    .select({ platformId: items.platformId })
    .from(items)
    .innerJoin(decisions, eq(decisions.itemId, items.id))
    .where(and(eq(items.source, source), notExpiredKeep()))
    .all();
  return new Set(rows.flatMap((r) => (r.platformId ? [r.platformId] : [])));
}

/**
 * How many items of this deck were decided and are still on the phone, for the "#023 / 412" counter
 * and "412 left". Items already moved to the trash are no longer in the library's count either.
 */
export function countDecidedInRange(source: Item['source'], range: DeckRange): number {
  const filters = [
    eq(items.source, source),
    or(isNull(pendingDeletes.status), ne(pendingDeletes.status, 'deleted')),
    notExpiredKeep(),
  ];
  if (range.createdAfter !== undefined) filters.push(gte(items.createdAt, new Date(range.createdAfter)));
  if (range.createdBefore !== undefined) filters.push(lt(items.createdAt, new Date(range.createdBefore)));
  const row = db
    .select({ n: count() })
    .from(decisions)
    .innerJoin(items, eq(decisions.itemId, items.id))
    .leftJoin(pendingDeletes, eq(pendingDeletes.itemId, items.id))
    .where(and(...filters))
    .get();
  return row?.n ?? 0;
}

/** Total bytes moved to the trash so far ("You freed"). */
export function totalBytesFreed(): number {
  return Number(
    db
      .select({ n: sum(sessions.bytesFreed) })
      .from(sessions)
      .get()?.n ?? 0,
  );
}

/** Items waiting in the bin. */
export function binCount(): number {
  return db.select({ n: count() }).from(pendingDeletes).where(eq(pendingDeletes.status, 'queued')).get()?.n ?? 0;
}

/** Photos and videos marked "unsure", newest first: the Unsure deck (task 1.4). */
export function unsureItems(): MediaItem[] {
  const rows = db
    .select({
      source: items.source,
      platformId: items.platformId,
      path: items.path,
      createdAt: items.createdAt,
      width: items.width,
      height: items.height,
      durationS: items.durationS,
      sizeBytes: items.sizeBytes,
      mime: items.mime,
      sourceApp: items.sourceApp,
    })
    .from(items)
    .innerJoin(decisions, eq(decisions.itemId, items.id))
    .where(eq(decisions.decision, 'unsure'))
    .orderBy(desc(items.createdAt))
    .all();
  return rows.flatMap((r): MediaItem[] => {
    if (!r.platformId || !r.path) return [];
    const base = {
      platformId: r.platformId,
      createdAt: r.createdAt?.getTime() ?? 0,
      width: r.width ?? 0,
      height: r.height ?? 0,
      durationS: r.durationS,
    };
    if (r.source !== 'file') return [{ ...base, kind: r.source, uri: r.path }];
    // Files keep their plain path in the database; cards need the details back.
    const name = r.path.slice(r.path.lastIndexOf('/') + 1);
    const ext = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1).toLowerCase() : '';
    return [
      {
        ...base,
        kind: 'file',
        uri: `file://${r.path}`,
        file: { name, size: r.sizeBytes, mime: r.mime, sourceApp: r.sourceApp ?? '', ext },
      },
    ];
  });
}
