# Phase 4: Pro, garden, notifications, polish (week 5)

## 4.1 Payments and paywall

- react-native-purchases (RevenueCat). Products: `pro_lifetime` (one-time), `pro_yearly`. Entitlement `pro`. Cache Pro status locally so the app works offline.
- Port `paywall.html`. Restore purchases button. No weekly plan.
- Free limit: 150 deletes per day (counter in settings, resets at local midnight). When reached: show paywall with option to watch a rewarded ad (+150).
- Owner creates the products in Play Console and RevenueCat; you give exact step-by-step instructions.

Status (2026-12-23): paywall, daily limit, offline Pro flag and dev switches are built. **Blocked:** the owner has no Google Play developer account yet ($25), so RevenueCat / react-native-purchases are not added. Connect them before launch (publishing needs the account anyway); only `src/services/pro.ts` changes.

Done when:
- [x] Paywall ported; 150 deletes/day counted on real deletes, reset at local midnight; limit opens the paywall
- [ ] A test purchase with a Play license tester unlocks Pro, and Restore works after reinstall.

## 4.2 Rewarded ads

- react-native-google-mobile-ads, rewarded format only, test IDs in development. Never show an ad during a swipe. Pro users see no ads.
- Uses: +150 deletes, +1 streak freeze.
- Owner, 2026-12-23: **no AdMob / Play account, no money for one.** Build it as a working proof with Google's public **test** IDs only (test app id `ca-app-pub-3940256099942544~3347511713`, rewarded unit `ca-app-pub-3940256099942544/5224354917`): they serve real-looking "Test Ad" videos without any account. Real IDs get swapped in later, in one config place. Native library → goes into the next batched EAS rebuild (owner approved the library for this proof).
- Paywall gets "Watch an ad (+150 today)" under the plans when the limit is reached; reward via `grantAdBonus()` in src/services/pro.ts.

Done when:
- [ ] Watching a test rewarded ad grants the reward exactly once.

## 4.3 Zitouna garden

- Port `garden.html`. `src/services/streak.ts`:
  - Daily goal met = 50 swipes OR 100 MB freed that day (local date). Store in `streak_days`.
  - Each goal day moves the tree up one stage (7 stages: seed, sprout, sapling, young tree, flowering, olives, full tree). At stage 7 the tree is planted in the grove (`trees` status grown) and a new seed starts.
  - 2 missed days = wilting look; 4 missed days = tree dries (status dried), streak resets, new seed.
  - Streak freeze: 1 free per week, +1 per rewarded ad, Pro gets 2 per week. A freeze covers one missed day automatically.
- Tree stages are static images in `assets/images/tree/stage-1..7.png` plus `wilted.png` and `dried.png` (owner provides; use placeholders until then).
- Streak badge on Home. Progress line "Today 34 / 50".

Done when:
- [x] Unit tests cover: goal met, 1/2/4 missed days, freeze used, stage 7 → grove. (Use an injectable clock.)

## 4.4 Local notifications

- expo-notifications, local only. Ask permission only after the first successful clean, with a friendly pre-prompt.
- Messages come from `docs/NOTIFICATIONS_COPY.md` → copy into `src/i18n/notifications.<lang>.json`, pick randomly without repeating the last 5.
- MVP triggers: daily nudge at the user's chosen time (default 19:00), streak-at-risk at 20:30 if the goal isn't met, wilting warning (Savage tone only or when 2 days missed).
- Rules: max 1 per day (2 if streak at risk), quiet hours 22:00-09:00, after 3 ignored in a row switch to weekly, tone setting Gentle / Cheeky / Savage, log in `notification_log`. Reschedule on app open.
- Tapping a notification opens the right screen (deck or garden).

Status (2026-12-24): built. Rules in `src/utils/notifyPlan.ts` (9 unit tests), scheduling in `src/services/notifications.ts`: plans up to 3 reminders (then one a week later, so an ignored app never sends more than 3 in a row) on every app open/close, logs shown ones in `notification_log`, opened = tapped. Settings → Notifications: on/off, time (09/12/17/19/21h, simple chips instead of a native time picker), tone. Pre-prompt on the success screen after the first clean. Home dev button: notification in 10 s. Needs the build with expo-notifications (all remaining native libraries were installed at once on 2026-12-24, owner's request: notifications, background task, view-shot, sharing, store review, Sentry with upload off, RevenueCat).

Done when:
- [ ] With the clock set forward on a test phone, the right messages arrive at the right times and none during quiet hours.

## 4.5 Stats, settings, share card

- Port `stats.html` and `settings.html`. Settings: language, **theme (Electric Myth / Original)**, light/dark, left-handed swipe, haptics, confirm before delete, folders to scan, notification time, tone, quiet hours, privacy policy link, rate app, version.
- Share card on the success screen: render a story-size image (react-native-view-shot) and open the share sheet.

Status (2026-12-24): built. Stats screen (app/stats.tsx, Home header button): freed per week (last 4, from sessions), items reviewed, keep vs delete, 7-day calendar (garden marks), badges First GB / 1,000 swipes / 7-day best streak. Settings added: confirm before delete (Bin asks "Delete N items (size)?", default on), folders to scan (Download / Documents / WhatsApp / Telegram chips, at least one stays on), quiet hours shown (fixed 22-09, D11), privacy policy (link comes in 4.6, `src/constants/links.ts`), rate app (in-app review, else Play page; does nothing visible until the app is on Play), version. Share card: success screen "Share my result" → 1080x1920 picture with totals only → share sheet.

Done when:
- [ ] Every setting is saved and survives a restart.

## 4.6 Crash reports and store prep

- Sentry with path/name scrubbing (beforeSend removes file paths and names).
- Help the owner prepare: privacy policy page (simple static HTML for GitHub Pages), Play Data safety answers, the All files access and photo permission declarations (with a screen recording script), store text in EN/FR/AR, screenshot list.

Status (2026-12-24): code done, waiting on the owner. `src/services/crash.ts` (Sentry, off until SENTRY_DSN is pasted; JS errors only, native crash handler off because it skips beforeSend; no screenshots / view hierarchy / tracing), scrubbing in `src/utils/scrub.ts` (2 unit tests: paths, content/file URIs, file names up to 5 words, user/device name). Home dev button "Send test crash to Sentry" (message holds a fake path + names that must arrive as [path] / [file]). Store prep in `docs/store/`: docs/privacy/index.html (EN/FR/AR, needs [DATE] and [CONTACT EMAIL], then GitHub Pages + PRIVACY_URL), data-safety.md, permissions.md (+ recording script), listing.md (title is 32 chars, Play max 30: owner picks), screenshots.md.

Done when:
- [ ] A test crash shows in Sentry without any file names.

## 4.7 Daily limit survives reinstall (owner question, 2026-12-23)

Problem: the 150/day counter lives in the app database, so uninstall + reinstall resets it. With no server there is no perfect fix; make it costly, not impossible:
- Reinstalling already wipes the Bin, decisions and progress, so a cheater re-swipes everything. Accept this for a free app.
- Keep Android Auto Backup on (default) so Google restores the database on reinstall when the user has backup turned on.
- If "All files access" is granted (files decks), also write `{day, used, bonus}` to a hidden file `/storage/emulated/0/.zeroclutter/limit.json` (survives uninstall) and on start take the larger `used` of the two for today.
- Later, with Play: RevenueCat keeps Pro across reinstalls through the Google account (Restore).

Done when:
- [ ] Use 150, uninstall, reinstall with All files access: the limit is still reached today.

## 4.8 Kept items screen + "show kept again" timer (owner, 2026-12-23)

- New **Kept** screen (from Stats or Settings → "Kept items"): grid of everything swiped right (photos, videos, files), newest first, with type chips (All / Photos / Videos / Files) and the total size. Tap an item: options "Move to Bin" or "Review again" (removes the keep decision, so it comes back in its deck). Same tile style as the Bin, including file previews.
- Settings → Cleaning → **"Show kept items again after"**: Never (default) / 1 month / 3 months / 6 months / 1 year. Keep decisions older than that stop counting as decided, so those items return to their decks (decided_at is already stored in `decisions`). Unsure items are not affected.
- Not in Stitch: same layout as the Bin.

Done when:
- [x] Kept screen lists every kept item; "Review again" puts it back in its deck.
- [x] With the timer at 1 month (dev switch to fake old dates), old keeps reappear in decks.

## 4.9 Card order: size, date, random (owner, 2026-12-23)

- Settings → Cleaning → **"Card order"**: Biggest first (default for videos/files) / Newest first / Oldest first / Random. Applies to every deck; month decks keep their month, just reorder inside it.
- New Home/Decks deck **"Random mix"**: random photos and videos from the whole phone, no filter (re-shuffled each time it opens, already-decided items skipped).
- Optional quick switch: tap the deck title chip in the swipe screen to change order for this session only.
- Random must stay smooth: shuffle IDs only (Fisher-Yates over the cached list), load cards in pages as today.

Done when:
- [x] Changing Card order changes the order in an open-again deck; Random mix shows a different order each time.

