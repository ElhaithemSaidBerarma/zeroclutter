// Zitouna garden engine (task 4.3, D10). Pure: the service passes the goal days and "today", so tests
// can move the clock. State is advanced one finished day at a time; today never counts as missed.
//
// Rules: a goal day (50 swipes or 100 MB freed) grows the tree one stage (1 seed … 7 full tree). A tree
// at stage 7 is planted in the grove on the next day and a new seed starts. A missed day first uses a
// streak freeze (weekly allowance, then ad-earned ones). Uncovered misses: 2 in a row = wilting, 4 =
// the tree dries, the streak resets and a new seed starts.

export const GOAL_SWIPES = 50;
export const GOAL_BYTES = 100 * 1024 * 1024;
export const STAGES = 7;
export const WILT_AFTER = 2;
export const DRY_AFTER = 4;

export type GardenState = {
  /** Last finished day already processed (YYYY-MM-DD); null = brand new garden. */
  day: string | null;
  stage: number;
  streak: number;
  /** Uncovered missed days in a row. */
  missedRun: number;
  /** Monday of the week the allowance belongs to. */
  week: string;
  weekUsed: number;
  /** Freezes earned from ads, kept until used. */
  bonus: number;
  /** Days covered by a freeze (last 14), for the week circles. */
  frozen: string[];
};

export type GardenEvent = { kind: 'grown' | 'dried'; date: string };

export const newGarden = (): GardenState => ({
  day: null,
  stage: 1,
  streak: 0,
  missedRun: 0,
  week: '',
  weekUsed: 0,
  bonus: 0,
  frozen: [],
});

export const isGoalMet = (swipes: number, bytes: number) => swipes >= GOAL_SWIPES || bytes >= GOAL_BYTES;

/** Date math on YYYY-MM-DD strings in UTC, so daylight saving never skips or repeats a day. */
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

/** Monday of the week containing this day. */
export function weekOf(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 Sunday
  return addDays(day, -((dow + 6) % 7));
}

/** Processes every finished day up to yesterday. */
export function advance(
  start: GardenState,
  goalDays: ReadonlySet<string>,
  today: string,
  freezesPerWeek: number,
): { state: GardenState; events: GardenEvent[] } {
  const s: GardenState = { ...start, frozen: [...start.frozen] };
  const events: GardenEvent[] = [];
  const yesterday = addDays(today, -1);
  if (s.day === null) {
    // New garden: starts today, nothing before counts as missed.
    s.day = yesterday;
    s.week = weekOf(today);
    return { state: s, events };
  }
  for (let d = addDays(s.day, 1); d <= yesterday; d = addDays(d, 1)) {
    if (s.stage >= STAGES) {
      events.push({ kind: 'grown', date: addDays(d, -1) });
      s.stage = 1;
    }
    const week = weekOf(d);
    if (week !== s.week) {
      s.week = week;
      s.weekUsed = 0;
    }
    if (goalDays.has(d)) {
      s.stage += 1;
      s.streak += 1;
      s.missedRun = 0;
    } else if (s.weekUsed < freezesPerWeek) {
      s.weekUsed += 1;
      s.frozen.push(d);
    } else if (s.bonus > 0) {
      s.bonus -= 1;
      s.frozen.push(d);
    } else {
      s.missedRun += 1;
      if (s.missedRun >= DRY_AFTER) {
        events.push({ kind: 'dried', date: d });
        s.stage = 1;
        s.streak = 0;
        s.missedRun = 0;
      }
    }
    s.day = d;
  }
  s.frozen = s.frozen.slice(-14);
  return { state: s, events };
}

/** Manual rescue from the wilting screen: an ad-earned freeze covers the latest missed day. */
export function useBonusFreeze(state: GardenState): GardenState {
  if (state.bonus <= 0 || state.missedRun <= 0 || !state.day) return state;
  return {
    ...state,
    bonus: state.bonus - 1,
    missedRun: state.missedRun - 1,
    frozen: [...state.frozen, state.day].slice(-14),
  };
}

export type GardenView = {
  stage: number;
  streak: number;
  wilting: boolean;
  missedRun: number;
  freezesLeft: number;
  todayMet: boolean;
};

/** What the screen shows: today's goal already counts once it is met. */
export function viewOf(state: GardenState, todayMet: boolean, freezesPerWeek: number, today: string): GardenView {
  const weekLeft = state.week === weekOf(today) ? Math.max(0, freezesPerWeek - state.weekUsed) : freezesPerWeek;
  const stage = state.stage >= STAGES ? STAGES : state.stage;
  return {
    stage: todayMet ? Math.min(STAGES, stage + 1) : stage,
    streak: state.streak + (todayMet ? 1 : 0),
    wilting: !todayMet && state.missedRun >= WILT_AFTER,
    missedRun: todayMet ? 0 : state.missedRun,
    freezesLeft: weekLeft + state.bonus,
    todayMet,
  };
}
