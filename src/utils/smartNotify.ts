// Smart notifications (task 6.8), pure: which "smart" message, if any, should take the next daily slot.
// It never adds a notification: it only replaces the text of the next planned one (D11 still caps it at
// one a day). Messages hold counts and sizes only, never names.

export type SmartType = 'grown' | 'storage' | 'junk' | 'bigFile' | 'weekly';

export type SmartInput = {
  today: string; // YYYY-MM-DD
  weekday: number; // 0 = Sunday
  treeGrownSince: boolean; // a tree was planted in the grove since the last check
  storageUsedShare: number; // 0..1
  newScreenshots7d: number;
  biggestUndecidedVideo: number; // bytes
  freedThisWeek: number; // bytes
  /** Last day each type was used. */
  lastUsed: Partial<Record<SmartType, string>>;
};

export const STORAGE_FULL = 0.9;
export const JUNK_MIN = 15;
export const BIG_FILE_MIN = 300 * 1024 * 1024;
export const REPEAT_AFTER_DAYS = 7;

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/** The most useful message right now, or null. Same type at most once a week. */
export function chooseSmart(i: SmartInput): { type: SmartType; n?: number; size?: number } | null {
  const fresh = (t: SmartType) => !i.lastUsed[t] || daysBetween(i.lastUsed[t]!, i.today) >= REPEAT_AFTER_DAYS;
  if (i.treeGrownSince && fresh('grown')) return { type: 'grown' };
  if (i.storageUsedShare >= STORAGE_FULL && fresh('storage'))
    return { type: 'storage', n: Math.round(i.storageUsedShare * 100) };
  if (i.newScreenshots7d >= JUNK_MIN && fresh('junk')) return { type: 'junk', n: i.newScreenshots7d };
  if (i.biggestUndecidedVideo >= BIG_FILE_MIN && fresh('bigFile'))
    return { type: 'bigFile', size: i.biggestUndecidedVideo };
  if (i.weekday === 0 && i.freedThisWeek > 0 && fresh('weekly')) return { type: 'weekly', size: i.freedThisWeek };
  return null;
}
