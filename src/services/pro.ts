// Pro status and the free daily delete limit (task 4.1). Pro is stored on the phone so the app works
// offline. Real purchases go through RevenueCat (react-native-purchases), added once the owner has a
// Google Play developer account; until then buying reports 'unavailable'.
import { getSetting, setSetting } from '@/db/queries/settings';
import { addBonus, addUsed, deletesLeft, forToday, localDay, type LimitState } from '@/utils/dailyLimit';

const PRO = 'pro.active';
const LIMIT = 'limit.today';

export type ProPlan = 'lifetime' | 'yearly';
export type PurchaseResult = 'purchased' | 'cancelled' | 'failed' | 'unavailable';

/** Fallback prices (D8) until the store gives localized ones. */
export const PLAN_PRICES: Record<ProPlan, string> = { lifetime: '$9.99', yearly: '$14.99' };

export const isPro = () => getSetting(PRO) === '1';
export const setPro = (on: boolean) => setSetting(PRO, on ? '1' : '0');

/** Store connection lands with the Play developer account (see docs/tasks/phase-4). */
export const purchasesAvailable = () => false;

export async function purchase(_plan: ProPlan): Promise<PurchaseResult> {
  return 'unavailable';
}

export async function restorePurchases(): Promise<PurchaseResult> {
  return 'unavailable';
}

function readLimit(): LimitState {
  let saved: LimitState | null = null;
  try {
    saved = JSON.parse(getSetting(LIMIT) ?? 'null');
  } catch {}
  return forToday(saved, localDay());
}

const writeLimit = (state: LimitState) => setSetting(LIMIT, JSON.stringify(state));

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
