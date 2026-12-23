// Rewarded ads (task 4.2). Proof build with Google's public TEST ids (owner has no AdMob/Play account,
// 2026-12-23): they play real "Test Ad" videos without an account. To go live, put the real rewarded
// unit id in REWARDED_UNIT and the real app id in app.config.ts (ADMOB_APP_ID). Rules: only after the
// user taps "Watch an ad", never during a swipe, never for Pro users. Non-personalized ads only.
import { requireOptionalNativeModule } from 'expo';

import { isPro } from './pro';

type Ads = typeof import('react-native-google-mobile-ads');

// The ads library is native: phones on an older build don't have it, so the button just stays hidden.
const Ads: Ads | null =
  requireOptionalNativeModule('RNGoogleMobileAdsRewardedModule') !== null
    ? (require('react-native-google-mobile-ads') as Ads)
    : null;

const REWARDED_UNIT: string | null = null; // real id later; null = Google test id

export type AdResult = 'rewarded' | 'closed' | 'failed' | 'unavailable';

/** Why the last ad failed (code + message from the ads library), shown in development builds. */
export let lastAdError: string | null = null;
const fail = (where: string, e: unknown) => {
  const err = e as { code?: string; message?: string } | undefined;
  lastAdError = `${where}: ${err?.code ?? ''} ${err?.message ?? String(e)}`.trim();
  console.warn('[ads]', lastAdError);
};

export const adsAvailable = () => Ads !== null && !isPro();

let started: Promise<unknown> | null = null;

/** Loads and shows one rewarded ad. Resolves 'rewarded' at most once per ad. */
export async function showRewardedAd(): Promise<AdResult> {
  if (!Ads || isPro()) return 'unavailable';
  const { default: mobileAds, RewardedAd, RewardedAdEventType, AdEventType, TestIds } = Ads!;
  try {
    started ??= mobileAds().initialize();
    await started;
  } catch (e) {
    started = null;
    fail('initialize', e);
    return 'failed';
  }
  // Some phones' WebView fails the first request with "Unable to obtain a JavascriptEngine"
  // (a known Google ads SDK issue, often transient): retry that one a couple of times.
  for (let attempt = 1; ; attempt++) {
    const result = await loadAndShow();
    const engineGlitch = /JavascriptEngine/i.test(lastAdError ?? '');
    if (result !== 'failed' || !engineGlitch || attempt >= 3) return result;
    await new Promise((r) => setTimeout(r, 2000));
  }

  function loadAndShow(): Promise<AdResult> {
    lastAdError = null;
    const ad = RewardedAd.createForAdRequest(REWARDED_UNIT ?? TestIds.REWARDED, {
      requestNonPersonalizedAdsOnly: true,
    });
    return new Promise<AdResult>((resolve) => {
      let earned = false;
      let done = false;
      const unsubs: (() => void)[] = [];
      const finish = (result: AdResult) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        unsubs.forEach((u) => u());
        resolve(result);
      };
      // No ad within 20 s (offline, no fill): give up instead of leaving the user waiting.
      const timer = setTimeout(() => {
        fail('timeout', 'no ad after 20 s');
        finish('failed');
      }, 20_000);
      unsubs.push(
        ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
          clearTimeout(timer);
          ad.show().catch((e) => {
            fail('show', e);
            finish('failed');
          });
        }),
        ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
          earned = true;
        }),
        ad.addAdEventListener(AdEventType.CLOSED, () => finish(earned ? 'rewarded' : 'closed')),
        ad.addAdEventListener(AdEventType.ERROR, (e) => {
          fail('load', e);
          finish('failed');
        }),
      );
      ad.load();
    });
  }
}
