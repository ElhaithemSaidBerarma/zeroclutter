// Crash reports (task 4.6): Sentry, the only crash service allowed (CLAUDE.md). Off until the owner puts a
// DSN below (free Sentry account → project → Client Keys). Every event and breadcrumb is scrubbed
// (src/utils/scrub.ts): no file names, no paths, no user or device name. No screenshots, no view
// hierarchy (it could hold file names shown on screen), no performance tracing.
import { NativeModules, TurboModuleRegistry } from 'react-native';

import { scrubDeep, scrubEvent } from '@/utils/scrub';

type SentryLib = typeof import('@sentry/react-native');

/** Paste the DSN here to turn crash reports on (no rebuild needed). */
const SENTRY_DSN: string | null = null;

const hasNative = !!(TurboModuleRegistry.get('RNSentry') ?? NativeModules.RNSentry);
const Sentry: SentryLib | null = hasNative ? (require('@sentry/react-native') as SentryLib) : null;

let on = false;
export const crashReportsOn = () => on;

export function initCrashReports() {
  if (!Sentry || !SENTRY_DSN || on) return;
  Sentry.init({
    dsn: SENTRY_DSN,
    environment: __DEV__ ? 'development' : 'production',
    sendDefaultPii: false,
    attachScreenshot: false,
    attachViewHierarchy: false,
    tracesSampleRate: 0,
    // Native crashes are sent by the Android SDK itself and skip beforeSend, so they could carry a path
    // from a Java exception message: only JS errors (which include native module errors) are reported.
    enableNativeCrashHandling: false,
    beforeSend: (event) => scrubEvent(event),
    beforeBreadcrumb: (crumb) => scrubDeep(crumb),
  });
  on = true;
}

/** Dev switch: sends a test error whose message holds a fake path and file name (they must arrive scrubbed). */
export function sendTestCrash(): boolean {
  if (!Sentry || !on) return false;
  Sentry.captureException(
    new Error('Test crash: could not open /storage/emulated/0/DCIM/Camera/IMG_1234.jpg and "Holiday video.mp4"'),
  );
  return true;
}
