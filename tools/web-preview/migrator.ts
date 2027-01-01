// The app's migrations, then a used phone: 12 days of cleaning, two grown trees, a few decisions.
import { useEffect, useState } from 'react';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';

import type { Db } from '@/db/client';
import { sessions, settings, streakDays, trees } from '@/db/schema';
import { addDays } from '@/utils/garden';
import { localDay } from '@/utils/dailyLimit';

const DAY = 86_400_000;
const MB = 1024 * 1024;

function seed(db: Db) {
  if (db.select().from(settings).all().length) return;
  const params = new URLSearchParams(location.search);
  if (params.has('fresh')) return; // first launch: onboarding
  const today = localDay();
  const set = (key: string, value: string) => db.insert(settings).values({ key, value }).run();
  set('onboarding.done', '1');
  set('pro.active', params.has('free') ? '0' : '1');
  set('map.scannedAt', String(Date.now() - 3_600_000));
  set('notify.asked', '1');
  set('stats.bestStreak', '19');
  set(
    'garden.state',
    JSON.stringify({
      day: addDays(today, -1),
      stage: 6,
      streak: 12,
      missedRun: 0,
      week: today,
      weekUsed: 0,
      bonus: 1,
      frozen: [],
    }),
  );
  for (let i = 1; i <= 12; i++)
    db.insert(streakDays)
      .values({ date: addDays(today, -i), swipes: 50 + i * 3, bytesFreed: 400 * MB, goalMet: true })
      .run();
  db.insert(streakDays).values({ date: today, swipes: 34, bytesFreed: 0, goalMet: false }).run();
  [3.1, 2.4, 4.6, 1.9, 2.8].forEach((gb, i) => {
    const at = new Date(Date.now() - (1 + i * 6) * DAY);
    db.insert(sessions)
      .values({ startedAt: at, endedAt: at, deletedCount: 120, bytesFreed: Math.round(gb * 1024 * MB) })
      .run();
  });
  for (const [status, days] of [
    ['grown', 34],
    ['grown', 21],
    ['dried', 48],
    ['grown', 13],
  ] as const) {
    const at = new Date(Date.now() - days * DAY);
    db.insert(trees)
      .values({ stage: status === 'grown' ? 7 : 1, status, startedAt: at, endedAt: at })
      .run();
  }
}

export function useMigrations(db: Db, migrations: Parameters<typeof migrate>[1]) {
  const [state, setState] = useState<{ success: boolean; error?: Error }>({ success: false });
  useEffect(() => {
    migrate(db, migrations)
      .then(() => seed(db))
      .then(() => setState({ success: true }))
      .catch((error) => setState({ success: false, error }));
  }, [db, migrations]);
  return state;
}
