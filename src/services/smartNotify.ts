// Smart notifications (task 6.8): gathers counts on the phone (never names), picks one message with
// chooseSmart and stores it. The next planned daily reminder uses it instead of a normal nudge, so D11's
// one-a-day rule still holds. Runs from the background task and when the app opens.
import { Paths } from 'expo-file-system';

import { getSetting, setSetting } from '@/db/queries/settings';
import { getStats } from '@/db/queries/stats';
import { grove } from '@/db/queries/streak';
import { localDay } from '@/utils/dailyLimit';
import { chooseSmart, type SmartInput, type SmartType } from '@/utils/smartNotify';

import { FileScanner } from '../../modules/file-scanner';
import { decidedSet } from './decks';

const KEY = 'notify.smart';
const LAST = 'notify.smartLast';
const GROVE_SEEN = 'notify.groveSeen';

export type SmartPick = { type: SmartType; n?: number; size?: number; day: string };

const read = <T>(key: string, fallback: T): T => {
  try {
    return JSON.parse(getSetting(key) ?? '') as T;
  } catch {
    return fallback;
  }
};

export const pendingSmart = () => read<SmartPick | null>(KEY, null);

/** Called when the smart message was shown: clear it and remember the day for the weekly limit. */
export function smartShown(type: SmartType) {
  setSetting(KEY, 'null');
  setSetting(LAST, JSON.stringify({ ...read<Record<string, string>>(LAST, {}), [type]: localDay() }));
}

const CHECKED = 'notify.smartCheckedAt';
const MIN_GAP_MS = 6 * 60 * 60 * 1000;

/** On app open: only when reminders are on and the last check is old (the background task does the rest). */
export function checkSmartIfDue(notifyOn: boolean) {
  if (!notifyOn || Date.now() - Number(getSetting(CHECKED) ?? 0) < MIN_GAP_MS) return Promise.resolve(null);
  return checkSmart();
}

/** What the last check saw (dev toast only). */
let lastInput: SmartInput | null = null;

export async function checkSmart(now = new Date()): Promise<SmartPick | null> {
  setSetting(CHECKED, String(now.getTime()));
  const today = localDay(now);
  const groveSize = grove().filter((tr) => tr.status === 'grown').length; // dried trees don't count
  const seen = Number(getSetting(GROVE_SEEN) ?? groveSize);
  setSetting(GROVE_SEEN, String(groveSize));

  let screenshots = 0;
  let biggestVideo = 0;
  if (typeof FileScanner?.imageIndex === 'function') {
    const weekAgo = now.getTime() - 7 * 86_400_000;
    screenshots = (await FileScanner.imageIndex()).filter((p) => p.screenshot && p.createdAt > weekAgo).length;
  }
  if (typeof FileScanner?.listMediaBySize === 'function') {
    const decided = decidedSet();
    const page = await FileScanner.listMediaBySize('video', 0, 20);
    biggestVideo = page.items.find((v) => !decided.has(v.id))?.size ?? 0;
  }
  let used = 0;
  try {
    used = 1 - Paths.availableDiskSpace / Paths.totalDiskSpace;
  } catch {
    used = 0;
  }
  const weekBytes = getStats().weeks.at(-1)?.bytes ?? 0;

  const input = {
    today,
    weekday: now.getDay(),
    treeGrownSince: groveSize > seen,
    storageUsedShare: Number.isFinite(used) ? used : 0,
    newScreenshots7d: screenshots,
    biggestUndecidedVideo: biggestVideo,
    freedThisWeek: weekBytes,
    lastUsed: read(LAST, {}),
  };
  lastInput = input;
  const pick = chooseSmart(input);
  const result = pick ? { ...pick, day: today } : pendingSmart();
  setSetting(KEY, JSON.stringify(result));
  return result;
}

/** Dev button: runs the background task now and tells what it found (Android test worker). */
export async function devTestSmart() {
  const { runBackgroundTaskNow } = await import('@/tasks/background');
  // Android only runs the task once the app is in the background; this just checks it is registered.
  const { isBackgroundTaskOn } = await import('@/tasks/background');
  void runBackgroundTaskNow().catch(() => undefined);
  const registered = await isBackgroundTaskOn();
  const pick = await checkSmart();
  const { ToastAndroid } = await import('react-native');
  const i = lastInput;
  const mb = (b: number) => `${Math.round(b / 1e6)} MB`;
  const seen = i
    ? `\nscreenshots 7d: ${i.newScreenshots7d} (needs 15) · biggest video: ${mb(i.biggestUndecidedVideo)} (needs 300) · storage ${Math.round(i.storageUsedShare * 100)}% (needs 90) · freed this week ${mb(i.freedThisWeek)} (Sundays)` +
      `\nlast sent (each waits 7 days): ${
        Object.entries(i.lastUsed)
          .map(([k, d]) => `${k} ${d}`)
          .join(', ') || 'none'
      }`
    : '';
  ToastAndroid.show(
    `background check ${registered ? 'on' : 'off (turn reminders on)'} · smart: ${pick ? pick.type : 'none'}${seen}`,
    ToastAndroid.LONG,
  );
  // Show the picked text in 10 s so it can be read (in the app's language).
  if (pick) {
    const { devShowSmart } = await import('./notifications');
    await devShowSmart(pick);
  }
}
