// Pro status and the free daily delete limit (task 4.1). Pro is stored on the phone so the app works
// offline. Real purchases go through RevenueCat (react-native-purchases), added once the owner has a
// Google Play developer account; until then the paywall offers a free demo of Pro (owner, 2027-01-01).
import { getSetting, setSetting } from '@/db/queries/settings';
import { Directory, File } from 'expo-file-system';
import { useSyncExternalStore } from 'react';

import { hasAllFilesAccess } from '@/services/files';
import { storageRoot } from '@/services/storageMap';
import { addBonus, addUsed, deletesLeft, forToday, localDay, mergeLimit, type LimitState } from '@/utils/dailyLimit';

const PRO = 'pro.active';
const LIMIT = 'limit.today';

export type ProPlan = 'lifetime' | 'yearly';
export type PurchaseResult = 'purchased' | 'cancelled' | 'failed' | 'unavailable';

/** Fallback prices (D8) until the store gives localized ones. */
export const PLAN_PRICES: Record<ProPlan, string> = { lifetime: '$9.99', yearly: '$14.99' };

export const isPro = () => getSetting(PRO) === '1';
export const setPro = (on: boolean) => {
  setSetting(PRO, on ? '1' : '0');
  for (const listener of proListeners) listener();
};

const proListeners = new Set<() => void>();
const onProChange = (listener: () => void) => {
  proListeners.add(listener);
  return () => void proListeners.delete(listener);
};
/** Pro status for screens: they redraw as soon as it changes. */
export const useIsPro = () => useSyncExternalStore(onProChange, isPro);

/** Store connection lands with the Play developer account (see docs/tasks/phase-4). */
export const purchasesAvailable = () => false;

export async function purchase(_plan: ProPlan): Promise<PurchaseResult> {
  return 'unavailable';
}

export async function restorePurchases(): Promise<PurchaseResult> {
  return 'unavailable';
}

const parse = (raw: string | null): LimitState | null => {
  try {
    return raw ? (JSON.parse(raw) as LimitState) : null;
  } catch {
    return null;
  }
};

/**
 * Hidden copy outside the app's own storage (task 4.7): survives uninstall, so reinstalling doesn't
 * reset the limit. Only possible with "All files access"; without it the database copy is used alone
 * (Android Auto Backup may still restore it).
 */
function hiddenFile(): File | null {
  if (!hasAllFilesAccess()) return null;
  const root = storageRoot();
  return root ? new File(`file://${root}/.zeroclutter/limit.json`) : null;
}

function readHidden(): LimitState | null {
  try {
    const file = hiddenFile();
    return file?.exists ? parse(file.textSync()) : null;
  } catch {
    return null;
  }
}

function writeHidden(state: LimitState) {
  try {
    const file = hiddenFile();
    if (!file) return;
    const dir = new Directory(file.parentDirectory.uri);
    if (!dir.exists) dir.create({ intermediates: true });
    file.write(JSON.stringify(state));
  } catch {}
}

function readLimit(): LimitState {
  return mergeLimit(forToday(parse(getSetting(LIMIT)), localDay()), readHidden());
}

const writeLimit = (state: LimitState) => {
  setSetting(LIMIT, JSON.stringify(state));
  writeHidden(state);
};

/** Deletes left today on the free plan; Infinity with Pro. */
export function deletesLeftToday(): number {
  return isPro() ? Infinity : deletesLeft(readLimit());
}

/** Counted only for items really removed from the phone, not swipes. */
export function recordDeletes(count: number): void {
  if (!isPro()) writeLimit(addUsed(readLimit(), count));
}

/** +150 after a rewarded ad (task 4.2). */
export function grantAdBonus(): void {
  writeLimit(addBonus(readLimit()));
}

/** Developer switch: leave this many deletes for today. */
export function devSetLeft(left: number): void {
  const state = readLimit();
  writeLimit({ ...state, used: Math.max(0, 150 + state.bonus - left) });
}
