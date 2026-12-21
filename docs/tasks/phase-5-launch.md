# Phase 5: Launch (weeks 6 to 9)

## 5.1 Android public launch

- Fix all crashes and tester feedback from the closed test.
- After 14 days with 12+ opted-in testers, the owner applies for production access in Play Console.
- Production AAB with `eas build -p android --profile production`, submit with `eas submit`.
- Staged rollout: 20% → 50% → 100% over a few days, watching Sentry.

## 5.2 iPhone launch

- Owner joins the Apple Developer Program ($99/year).
- Check every feature on iOS: permissions text in app.config.ts (NSPhotoLibraryUsageDescription...), media-only storage map, folder picker for files, RTL, notifications.
- `eas build -p ios --profile production`, TestFlight, then App Store review. Store listing must lead with files, smart decks, storage map and Arabic support (avoid looking like a clone; Apple guideline 4.3).
