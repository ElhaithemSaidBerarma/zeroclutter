// Daily counters for the Zitouna garden (task 4.3): swipes and bytes freed per local day.
import { asc, desc, eq, ne, sql } from 'drizzle-orm';

import { isGoalMet } from '@/utils/garden';
import { localDay } from '@/utils/dailyLimit';

import { db } from '../client';
import { streakDays, trees } from '../schema';

function bump(swipes: number, bytes: number) {
  const date = localDay();
  const row = db.select().from(streakDays).where(eq(streakDays.date, date)).get();
  const next = {
    swipes: Math.max(0, (row?.swipes ?? 0) + swipes),
    bytesFreed: Math.max(0, (row?.bytesFreed ?? 0) + bytes),
  };
  db.insert(streakDays)
    .values({ date, ...next, goalMet: isGoalMet(next.swipes, next.bytesFreed) })
    .onConflictDoUpdate({
      target: streakDays.date,
      // Once met, a day stays met (an undo after reaching 50 doesn't take the water back).
      set: { ...next, goalMet: sql`${streakDays.goalMet} OR ${isGoalMet(next.swipes, next.bytesFreed) ? 1 : 0}` },
    })
    .run();
}

export const countSwipe = (delta: 1 | -1 = 1) => bump(delta, 0);
export const countFreed = (bytes: number) => bump(0, bytes);

export function today() {
  const row = db.select().from(streakDays).where(eq(streakDays.date, localDay())).get();
  return { swipes: row?.swipes ?? 0, bytes: row?.bytesFreed ?? 0, met: row?.goalMet ?? false };
}

export function goalDays(): Set<string> {
  return new Set(
    db
      .select({ date: streakDays.date })
      .from(streakDays)
      .where(eq(streakDays.goalMet, true))
      .orderBy(asc(streakDays.date))
      .all()
      .map((r) => r.date),
  );
}

/** Grove: grown and dried trees, oldest first. */
export function grove() {
  return db
    .select({ id: trees.id, status: trees.status, endedAt: trees.endedAt })
    .from(trees)
    .where(ne(trees.status, 'growing'))
    .orderBy(desc(trees.endedAt))
    .all()
    .reverse();
}

export function addToGrove(status: 'grown' | 'dried', day: string) {
  const [y, m, d] = day.split('-').map(Number);
  const at = new Date(y, m - 1, d, 12);
  db.insert(trees)
    .values({ stage: status === 'grown' ? 7 : 1, status, startedAt: at, endedAt: at })
    .run();
}
