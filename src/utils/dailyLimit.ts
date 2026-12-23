// Free plan limit (D8): 150 deletes per local day, +150 per rewarded ad. Pure logic so it can be tested
// without the database; src/services/pro.ts stores the state in settings.

export const DAILY_FREE_DELETES = 150;
export const AD_BONUS = 150;

export type LimitState = { day: string; used: number; bonus: number };

/** Local calendar day, e.g. 2026-12-23. The limit resets at local midnight, not UTC. */
export function localDay(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Yesterday's counts don't carry over. */
export function forToday(state: LimitState | null, today: string): LimitState {
  return state && state.day === today ? state : { day: today, used: 0, bonus: 0 };
}

export function deletesLeft(state: LimitState): number {
  return Math.max(0, DAILY_FREE_DELETES + state.bonus - state.used);
}

export function addUsed(state: LimitState, count: number): LimitState {
  return { ...state, used: state.used + Math.max(0, count) };
}

export function addBonus(state: LimitState): LimitState {
  return { ...state, bonus: state.bonus + AD_BONUS };
}

/**
 * Two copies of today's state (app database + hidden file that survives uninstall, task 4.7): keep the
 * higher counts, so reinstalling can't reset the limit. Other days are ignored.
 */
export function mergeLimit(a: LimitState, b: LimitState | null): LimitState {
  if (!b || b.day !== a.day) return a;
  return { day: a.day, used: Math.max(a.used, b.used), bonus: Math.max(a.bonus, b.bonus) };
}
