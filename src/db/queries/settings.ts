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

// Vibration on each swipe decision; on unless turned off.
const HAPTICS = 'haptics.enabled';
export const isHapticsOn = () => getSetting(HAPTICS) !== '0';
export const setHapticsOn = (on: boolean) => setSetting(HAPTICS, on ? '1' : '0');
