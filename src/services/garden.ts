// Zitouna garden service (task 4.3): keeps the engine state in settings, writes planted / dried trees
// to the grove. Call loadGarden() when the Garden or Home screen opens.
import { getSetting, setSetting } from '@/db/queries/settings';
import { addToGrove, goalDays, today } from '@/db/queries/streak';
import { localDay } from '@/utils/dailyLimit';
import { addDays, advance, newGarden, useBonusFreeze, viewOf, type GardenState, type GardenView } from '@/utils/garden';

import { isPro } from './pro';

const KEY = 'garden.state';

/** D10/4.3: 1 free freeze a week, Pro gets 2. */
export const freezesPerWeek = () => (isPro() ? 2 : 1);

function read(): GardenState {
  try {
    const raw = getSetting(KEY);
    return raw ? { ...newGarden(), ...(JSON.parse(raw) as GardenState) } : newGarden();
  } catch {
    return newGarden();
  }
}

const write = (state: GardenState) => setSetting(KEY, JSON.stringify(state));

export type DayMark = 'met' | 'frozen' | 'missed' | 'today' | 'none';

export type Garden = GardenView & {
  swipesToday: number;
  bytesToday: number;
  /** Last 7 days, oldest first, ending today. */
  week: { day: string; mark: DayMark }[];
  bonus: number;
};

export function loadGarden(): Garden {
  const day = localDay();
  const goals = goalDays();
  const { state, events } = advance(read(), goals, day, freezesPerWeek());
  for (const e of events) addToGrove(e.kind, e.date);
  write(state);
  const t = today();
  const firstDay = state.day ? null : day;
  const week = Array.from({ length: 7 }, (_, i) => addDays(day, i - 6)).map((d) => {
    let mark: DayMark;
    if (d === day) mark = t.met ? 'met' : 'today';
    else if (goals.has(d)) mark = 'met';
    else if (state.frozen.includes(d)) mark = 'frozen';
    else if (firstDay || !state.day || d > state.day) mark = 'none';
    else mark = 'missed';
    return { day: d, mark };
  });
  return {
    ...viewOf(state, t.met, freezesPerWeek(), day),
    swipesToday: t.swipes,
    bytesToday: t.bytes,
    week,
    bonus: state.bonus,
  };
}

/** +1 freeze after a rewarded ad (task 4.2 use). */
export function grantFreeze() {
  const s = read();
  write({ ...s, bonus: s.bonus + 1 });
}

/** Wilting screen "Use a streak freeze". */
export function rescueWithFreeze() {
  write(useBonusFreeze(read()));
}
