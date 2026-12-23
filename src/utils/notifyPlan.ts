// Zitouna's local notifications (task 4.4, decision D11), pure so it can be unit tested with any "now".
// Rules: max 1 a day (2 when the streak is at risk), nothing during quiet hours 22:00-09:00, after 3
// ignored in a row only one nudge a week, never one of the last 5 messages again.

export type Tone = 'gentle' | 'cheeky' | 'savage';
export const TONES: Tone[] = ['gentle', 'cheeky', 'savage'];
export type NotifyType = 'nudge' | 'risk' | 'wilt';

export const QUIET_START = 22; // 22:00
export const QUIET_END = 9; // 09:00
export const RISK_TIME = '20:30';
export const BACKOFF_AFTER = 3;
export const RECENT_LIMIT = 5;
export const PLAN_DAYS = 7;
export const TIME_OPTIONS = ['09:00', '12:00', '17:00', '19:00', '21:00'];
export const DEFAULT_TIME = '19:00';

export type PlanInput = {
  now: Date;
  /** Daily nudge time, "HH:MM". */
  time: string;
  tone: Tone;
  todayMet: boolean;
  /** Streak days that end tonight if the goal isn't met (0 = nothing to lose). */
  streak: number;
  /** Days missed in a row before today. */
  missedRun: number;
  /** Notifications in a row the user didn't open. */
  ignoredRun: number;
  lastSentAt: Date | null;
  wiltAfter: number;
};

export type Planned = { type: NotifyType; at: Date };

const parse = (time: string): [number, number] => {
  const [h, m] = time.split(':').map(Number);
  return [Number.isFinite(h) ? h : 19, Number.isFinite(m) ? m : 0];
};

/** Moves a time out of quiet hours: before 09:00 → 09:00, from 22:00 → 21:30. */
export function clampTime(time: string): [number, number] {
  const [h, m] = parse(time);
  if (h < QUIET_END) return [QUIET_END, 0];
  if (h >= QUIET_START) return [QUIET_START - 1, 30];
  return [h, m];
}

export const isQuiet = (d: Date) => d.getHours() >= QUIET_START || d.getHours() < QUIET_END;

const dayAt = (base: Date, addDays: number, [h, m]: [number, number]) =>
  new Date(base.getFullYear(), base.getMonth(), base.getDate() + addDays, h, m, 0, 0);

/** What to schedule from now on, oldest first. Rebuilt on every app open / close. */
export function planNotifications(i: PlanInput): Planned[] {
  const time = clampTime(i.time);
  const out: Planned[] = [];

  if (i.ignoredRun >= BACKOFF_AFTER) {
    // Weekly mode: one nudge, a week after the last one.
    const after = i.lastSentAt ? dayAt(i.lastSentAt, 7, time) : dayAt(i.now, 0, time);
    let at = after > i.now ? after : dayAt(i.now, 0, time);
    if (at <= i.now) at = dayAt(i.now, 1, time);
    return [{ type: 'nudge', at }];
  }

  const risk = parse(RISK_TIME);
  const riskMinutes = risk[0] * 60 + risk[1];
  for (let k = 0; k < PLAN_DAYS; k++) {
    if (k === 0 && i.todayMet) continue;
    // Days missed in a row by that day, if the app isn't opened in between.
    const missed = i.todayMet ? k - 1 : i.missedRun + k;
    // The streak is only alive today, or tomorrow when today's goal is already met.
    const streakAlive = (k === 0 && i.streak > 0) || (k === 1 && i.todayMet && i.streak > 0);
    const wilt = missed >= i.wiltAfter || (i.tone === 'savage' && missed >= 1);
    const late = time[0] * 60 + time[1] >= riskMinutes - 30;
    // Late nudge on a risk day: the 20:30 streak message replaces it.
    if (!(streakAlive && late && !wilt)) out.push({ type: wilt ? 'wilt' : 'nudge', at: dayAt(i.now, k, time) });
    if (streakAlive) out.push({ type: 'risk', at: dayAt(i.now, k, risk) });
  }
  const sorted = out.filter((p) => p.at > i.now && !isQuiet(p.at)).sort((a, b) => +a.at - +b.at);
  // If the app isn't opened again, each of these will count as ignored: stop after the ones that would
  // reach 3 ignored in a row, then one more a week later (the weekly mode). Opening the app rebuilds it.
  const kept = sorted.slice(0, Math.max(1, BACKOFF_AFTER - i.ignoredRun));
  const last = kept[kept.length - 1];
  if (last) kept.push({ type: 'nudge', at: dayAt(last.at, 7, time) });
  return kept;
}

/** Notifications not opened in a row, newest first. */
export function ignoredInARow(log: { opened: boolean }[]): number {
  let n = 0;
  for (const row of log) {
    if (row.opened) break;
    n++;
  }
  return n;
}

export type Pools = Record<NotifyType, Partial<Record<Tone, string[]>>>;

/**
 * Picks a message for this type and tone, skipping recent keys. Falls back to any tone of the type
 * when the language has no line for that tone. Key = "type.tone.index".
 */
export function pickMessage(
  pools: Pools,
  type: NotifyType,
  tone: Tone,
  recent: string[],
  random = Math.random,
): { key: string; text: string } | null {
  const pool = pools[type] ?? {};
  const tones: Tone[] = pool[tone]?.length ? [tone] : TONES.filter((t) => pool[t]?.length);
  const all = tones.flatMap((t) => (pool[t] ?? []).map((text, idx) => ({ key: `${type}.${t}.${idx}`, text })));
  if (!all.length) return null;
  const fresh = all.filter((m) => !recent.includes(m.key));
  const from = fresh.length ? fresh : all;
  return from[Math.floor(random() * from.length)] ?? from[0];
}

/** Adds keys to the recent list, newest last, keeping the last 5. */
export const pushRecent = (recent: string[], keys: string[]) => [...recent, ...keys].slice(-RECENT_LIMIT);
