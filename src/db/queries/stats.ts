// Stats screen numbers (task 4.5). All local; counts only, never names.
import { count, desc, eq, gte } from 'drizzle-orm';

import { localDay } from '@/utils/dailyLimit';
import { addDays, weekOf } from '@/utils/garden';

import { db } from '../client';
import { decisions, sessions } from '../schema';
import { totalBytesFreed } from './decks';
import { getNumberSetting, setSetting } from './settings';

export type WeekBar = { start: string; bytes: number };

export function getStats() {
  const totalFreed = totalBytesFreed();

  // Last 4 weeks (Monday to Sunday), oldest first.
  const thisWeek = weekOf(localDay());
  const starts = [21, 14, 7, 0].map((n) => addDays(thisWeek, -n));
  const [y, m, d] = starts[0].split('-').map(Number);
  const rows = db
    .select({ at: sessions.startedAt, bytes: sessions.bytesFreed })
    .from(sessions)
    .where(gte(sessions.startedAt, new Date(y, m - 1, d)))
    .all();
  const weeks: WeekBar[] = starts.map((start) => ({ start, bytes: 0 }));
  for (const r of rows) {
    const week = weeks.find((w) => w.start === weekOf(localDay(r.at)));
    if (week) week.bytes += r.bytes;
  }

  const countOf = (value: 'keep' | 'delete') =>
    db.select({ n: count() }).from(decisions).where(eq(decisions.decision, value)).get()?.n ?? 0;
  const reviewed = db.select({ n: count() }).from(decisions).get()?.n ?? 0;
  return { totalFreed, weeks, reviewed, kept: countOf('keep'), deleted: countOf('delete') };
}

const BEST = 'stats.bestStreak';

/** Best streak ever, updated with today's streak. */
export function bestStreak(current: number): number {
  const best = Math.max(getNumberSetting(BEST), current);
  setSetting(BEST, String(best));
  return best;
}

/** When the Bin was last emptied (garden weeds, task 6.7); null before the first clean. */
export function lastCleanAt(): Date | null {
  return (
    db.select({ at: sessions.startedAt }).from(sessions).orderBy(desc(sessions.startedAt)).limit(1).get()?.at ?? null
  );
}
