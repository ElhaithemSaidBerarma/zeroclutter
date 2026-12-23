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
- [ ] Unit tests cover: goal met, 1/2/4 missed days, freeze used, stage 7 → grove. (Use an injectable clock.)

## 4.4 Local notifications

- expo-notifications, local only. Ask permission only after the first successful clean, with a friendly pre-prompt.
- Messages come from `docs/NOTIFICATIONS_COPY.md` → copy into `src/i18n/notifications.<lang>.json`, pick randomly without repeating the last 5.
- MVP triggers: daily nudge at the user's chosen time (default 19:00), streak-at-risk at 20:30 if the goal isn't met, wilting warning (Savage tone only or when 2 days missed).
- Rules: max 1 per day (2 if streak at risk), quiet hours 22:00-09:00, after 3 ignored in a row switch to weekly, tone setting Gentle / Cheeky / Savage, log in `notification_log`. Reschedule on app open.
- Tapping a notification opens the right screen (deck or garden).

Done when:
- [ ] With the clock set forward on a test phone, the right messages arrive at the right times and none during quiet hours.

## 4.5 Stats, settings, share card

- Port `stats.html` and `settings.html`. Settings: language, **theme (Electric Myth / Original)**, light/dark, left-handed swipe, haptics, confirm before delete, folders to scan, notification time, tone, quiet hours, privacy policy link, rate app, version.
- Share card on the success screen: render a story-size image (react-native-view-shot) and open the share sheet.

Done when:
- [ ] Every setting is saved and survives a restart.

## 4.6 Crash reports and store prep

- Sentry with path/name scrubbing (beforeSend removes file paths and names).
- Help the owner prepare: privacy policy page (simple static HTML for GitHub Pages), Play Data safety answers, the All files access and photo permission declarations (with a screen recording script), store text in EN/FR/AR, screenshot list.

Done when:
- [ ] A test crash shows in Sentry without any file names.
