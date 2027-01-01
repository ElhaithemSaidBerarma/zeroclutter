// Crash reports (task 4.6): Sentry, the only crash service allowed (CLAUDE.md). Project
// madebyinfinite/zeroclutter (created 2026-12-24). Every event and breadcrumb is scrubbed
// (src/utils/scrub.ts): no file names, no paths, no user or device name. No screenshots, no view
// hierarchy and no Session Replay (they could show photos or file names on screen).
import { NativeModules, TurboModuleRegistry } from 'react-native';

import { scrubDeep, scrubEvent } from '@/utils/scrub';

type SentryLib = typeof import('@sentry/react-native');

/** Where reports go. A DSN is a public client key (it ships inside every app), so it can live in the code. */
const SENTRY_DSN: string | null =
  process.env.EXPO_PUBLIC_SENTRY_DSN ??
  'https://e8a2ef95744ceb66a26d458f5b54d955@o4512654465630208.ingest.de.sentry.io/4512654494662736';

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
    // App start and screen timing only (no network calls to trace besides ads). Every trace in dev builds.
    tracesSampleRate: __DEV__ ? 1 : 0.1,
    // Native crashes are sent by the Android SDK itself and skip beforeSend, so they could carry a path
    // from a Java exception message: only JS errors (which include native module errors) are reported.
    enableNativeCrashHandling: false,
    beforeSend: (event) => scrubEvent(event),
    beforeSendTransaction: (event) => scrubEvent(event),
    beforeBreadcrumb: (crumb) => scrubDeep(crumb),
  });
  on = true;
}

/** An error caught by the error screen (it would otherwise never be reported). Scrubbed like every event. */
export function reportError(error: Error) {
  if (Sentry && on) Sentry.captureException(error);
}

/** Dev switch: sends a test error whose message holds a fake path and file name (they must arrive scrubbed). */
export function sendTestCrash(): boolean {
  if (!Sentry || !on) return false;
  Sentry.captureException(
    new Error(
      `Sentry test error ${Date.now()}: could not open /storage/emulated/0/DCIM/Camera/IMG_1234.jpg and "Holiday video.mp4"`,
    ),
  );
  return true;
}
