import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from './schema';

const DB_NAME = 'zeroclutter.db';

export const sqlite = openDatabaseSync(DB_NAME);
// WAL = faster writes while the swipe screen reads; foreign keys are off by default in SQLite.
sqlite.execSync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

export const db = drizzle(sqlite, { schema });
export type Db = typeof db;
