import { sqlite } from '../client';

import { getNumberSetting } from './settings';

/** Numbers for the temporary dev screen: proves the database persists between launches. */
export function getDatabaseInfo() {
  const migrations = sqlite.getFirstSync<{ n: number }>('SELECT count(*) AS n FROM __drizzle_migrations')?.n ?? 0;
  const tables =
    sqlite.getFirstSync<{ n: number }>(
      "SELECT count(*) AS n FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '__drizzle%'",
    )?.n ?? 0;
  return { launches: getNumberSetting('dev.launchCount'), migrations, tables };
}
