import { CARD_ORDERS, type CardOrder } from '@/utils/cardOrder';
import { eq } from 'drizzle-orm';

import { db } from '../client';
import { settings } from '../schema';

export function getSetting(key: string): string | null {
  const row = db.select().from(settings).where(eq(settings.key, key)).get();
  return row?.value ?? null;
}

export function setSetting(key: string, value: string): void {
  db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } }).run();
}

export function getNumberSetting(key: string, fallback = 0): number {
  const raw = getSetting(key);
  const value = Number(raw);
  return raw !== null && Number.isFinite(value) ? value : fallback;
}

/** Adds 1 to a numeric setting and returns the new value. */
export function incrementSetting(key: string): number {
  const next = getNumberSetting(key) + 1;
  setSetting(key, String(next));
  return next;
}

const ONBOARDING_DONE = 'onboarding.done';

/** Onboarding is shown only on first launch (task 1.1). */
export const isOnboardingDone = () => getSetting(ONBOARDING_DONE) === '1';
export const setOnboardingDone = (done: boolean) => setSetting(ONBOARDING_DONE, done ? '1' : '0');

const LEFT_HANDED = 'swipe.leftHanded';

/** Left-handed swaps keep/delete directions (D5). Settings screen comes in phase 4. */
export const isLeftHanded = () => getSetting(LEFT_HANDED) === '1';
export const setLeftHanded = (on: boolean) => setSetting(LEFT_HANDED, on ? '1' : '0');

// Task 3.5 (owner, 2026-12-23): delete for good instead of the 30-day trash, so space comes back now.
const SKIP_TRASH = 'delete.skipTrash';
export const isSkipTrash = () => getSetting(SKIP_TRASH) === '1';
export const setSkipTrash = (on: boolean) => setSetting(SKIP_TRASH, on ? '1' : '0');

const CONFIRM_DELETE = 'delete.confirm';
/** Task 4.5: ask "Delete N items?" in the Bin before the batch delete. On by default. */
export const isConfirmDelete = () => getSetting(CONFIRM_DELETE) !== '0';
export const setConfirmDelete = (on: boolean) => setSetting(CONFIRM_DELETE, on ? '1' : '0');

const SKIPPED_FOLDERS = 'files.skippedFolders';
/** Task 4.5: folder groups the Files deck leaves out (ids from FOLDER_GROUPS in services/files.ts). */
export function getSkippedFolders(): string[] {
  try {
    const list = JSON.parse(getSetting(SKIPPED_FOLDERS) ?? '[]');
    return Array.isArray(list) ? list.map(String) : [];
  } catch {
    return [];
  }
}
export const setSkippedFolders = (ids: string[]) => setSetting(SKIPPED_FOLDERS, JSON.stringify(ids));

// Vibration on each swipe decision; on unless turned off.
const HAPTICS = 'haptics.enabled';
export const isHapticsOn = () => getSetting(HAPTICS) !== '0';
export const setHapticsOn = (on: boolean) => setSetting(HAPTICS, on ? '1' : '0');

// Task 4.8 (owner, 2026-12-23): kept items come back into their decks after this many months (0 = never).
const KEEP_RESURFACE = 'keep.resurfaceMonths';
export const KEEP_RESURFACE_OPTIONS = [0, 1, 3, 6, 12] as const;
export const getKeepResurfaceMonths = () => Number(getSetting(KEEP_RESURFACE) ?? 0) || 0;
export const setKeepResurfaceMonths = (months: number) => setSetting(KEEP_RESURFACE, String(months));

/** Keep decisions made before this time no longer count as decided; null = keeps never expire. */
export function keepCutoff(now: Date = new Date()): Date | null {
  const months = getKeepResurfaceMonths();
  if (months <= 0) return null;
  const cutoff = new Date(now);
  cutoff.setMonth(cutoff.getMonth() - months);
  return cutoff;
}

// Task 4.9: order of cards in every deck.
const CARD_ORDER = 'deck.order';
export const getCardOrder = (): CardOrder => {
  const v = getSetting(CARD_ORDER) as CardOrder | null;
  return v && CARD_ORDERS.includes(v) ? v : 'default';
};
export const setCardOrder = (order: CardOrder) => setSetting(CARD_ORDER, order);
