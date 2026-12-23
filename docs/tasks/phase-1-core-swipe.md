# Phase 1: Core photo swipe (weeks 1 to 2)

Goal: a user can swipe through their photos, queue deletions, undo, and confirm in the Bin. This build goes to the closed test.

## 1.1 Onboarding and permission screens

- Port `onboarding-1/2/3.html` and `permission.html` from the primary theme.
- Shown only on first launch (flag in settings). Language picker on slide 1.
- Permission: request photo + video access with expo-media-library. Handle "limited access" (Android 14+, iOS) and "denied" (explain + button to open settings).

Done when:
- [x] Fresh install shows onboarding once; a second launch goes straight to Home.
- [x] Denying permission shows a helpful screen, not a crash.

## 1.2 SwipeDeck component

- `src/components/SwipeDeck.tsx` with gesture-handler + Reanimated: drag, rotate up to 12°, KEEP / DELETE / UNSURE stamps fading in with distance, fly-off when dragged over 120 px or flung fast, spring back otherwise.
- Buttons (delete / unsure / keep) trigger the same animations. Light haptic on each decision (expo-haptics).
- Renders at most 3 cards. Calls `onDecision(item, 'keep' | 'delete' | 'unsure')`.
- Left-handed setting swaps directions.
- Must run at 60 fps on a cheap phone: animations on the UI thread only.

Done when:
- [x] Swiping 100 test cards quickly stays smooth and never shows a blank card.

## 1.3 Photo swipe screen

- `src/services/media.ts`: page through photos newest first, 200 at a time, grouped by month; skip items already decided.
- Port `swipe-photo.html` into `app/swipe/[deckId].tsx` using SwipeDeck. Card shows thumbnail, date, size, counter "#023 / 412". Tap = full-screen preview.
- Deck `month:YYYY-MM` and `all` work for now.

Done when:
- [x] Opening the "All" deck on a phone with 5,000+ photos shows the first card in under 2 seconds.

## 1.4 Decisions and undo

- Save every decision in `decisions` (and `pending_deletes` for delete) right away, so closing the app loses nothing.
- Undo button: reverts the last decision (stack, unlimited within the session), the card comes back with an animation.
- Kept items never appear again in any deck. Unsure items appear in an "Unsure" deck.

Done when:
- [x] Kill the app mid-session, reopen: progress and bin are intact.

## 1.5 Bin, batch delete, success screen

- Port `bin.html`: grid of queued items, total size, tap to restore one, confirm button.
- `src/services/deleter.ts`: delete all confirmed items in ONE call. Android 11+: MediaStore trash request (write a tiny native helper in the file-scanner module if expo-media-library can't trash; otherwise deleteAssetsAsync). iPhone: deleteAssetsAsync. Handle the user cancelling the system dialog.
- On success: record bytes freed in `sessions`, open `success.html` port (big GB freed, stats row). Share button can come later (Phase 4).

Done when:
- [x] Deleted photos appear in the phone's trash / Recently Deleted and can be restored there.
- [x] Cancelling the system dialog keeps everything in the Bin.

## 1.6 Basic Home + first tester build

- Port `home.html` with real data where available (storage free/used via expo-file-system, GB freed, "Continue" card for the current month deck). Deck row can show placeholders.
- Build a release (preview APK or AAB) with EAS and help the owner upload it to a **Google Play closed test** track.
- Owner: invite at least 12 testers (plan for 15-20). **The 14-day clock starts when 12 testers have opted in.**

Done when:
- [ ] Testers can install from Play (skipped by owner 2026-12-23; own phone did the full swipe → bin → delete cycle) and do a full swipe → bin → delete cycle.
