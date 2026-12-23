import { requireOptionalNativeModule } from 'expo';

import { isHapticsOn } from '@/db/queries/settings';

// expo-haptics is native: the dev build installed on the phone before task 1.2 does not contain it.
// Until the next build, decisions simply don't vibrate instead of crashing.
const available = requireOptionalNativeModule('ExpoHaptics') !== null;
const Haptics = available ? (require('expo-haptics') as typeof import('expo-haptics')) : null;

/** Light tap on each swipe decision (task 1.2). */
export function decisionHaptic(): void {
  if (!isHapticsOn()) return; // Settings / first setup switch (task 3.5)
  Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}
