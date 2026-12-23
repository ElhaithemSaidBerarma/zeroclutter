import { eq } from 'drizzle-orm';

import { db } from '../client';
import { decisions, pendingDeletes, type DecisionValue } from '../schema';
import { countSwipe } from './streak';

/**
 * Record a swipe. A delete only QUEUES the item in the bin (pending_deletes);
 * nothing is removed from the phone here (CLAUDE.md safety rules).
 */
export function recordDecision(itemId: number, decision: DecisionValue, deckId?: number): void {
  const firstTime = getDecision(itemId) === null;
  db.transaction((tx) => {
    tx.insert(decisions)
      .values({ itemId, decision, deckId, decidedAt: new Date() })
      .onConflictDoUpdate({ target: decisions.itemId, set: { decision, deckId, decidedAt: new Date() } })
      .run();
    if (decision === 'delete') {
      tx.insert(pendingDeletes)
        .values({ itemId, status: 'queued', queuedAt: new Date() })
        .onConflictDoUpdate({ target: pendingDeletes.itemId, set: { status: 'queued', queuedAt: new Date() } })
        .run();
    } else {
      tx.delete(pendingDeletes).where(eq(pendingDeletes.itemId, itemId)).run();
    }
  });
  if (firstTime) countSwipe(1); // garden daily goal (task 4.3)
}

/** Undo a swipe: forget the decision and take the item out of the bin. */
export function undoDecision(itemId: number): void {
  if (getDecision(itemId) !== null) countSwipe(-1);
  db.transaction((tx) => {
    tx.delete(decisions).where(eq(decisions.itemId, itemId)).run();
    tx.delete(pendingDeletes).where(eq(pendingDeletes.itemId, itemId)).run();
  });
}

/** The current decision for an item, or null if it was never decided. */
export function getDecision(itemId: number): DecisionValue | null {
  return db.select({ d: decisions.decision }).from(decisions).where(eq(decisions.itemId, itemId)).get()?.d ?? null;
}
