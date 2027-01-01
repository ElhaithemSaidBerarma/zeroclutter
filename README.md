<p align="center">
  <img src="assets/images/icon.png" width="96" alt="ZeroClutter icon">
</p>

<h1 align="center">ZeroClutter – Swipe Cleaner</h1>

<p align="center">
  Clean your phone like you swipe through cards: right to keep, left to delete, up if you're not sure.<br>
  Photos, videos and files. 100% on the phone, nothing uploaded.
</p>

<p align="center">
  <a href="https://elhaithemsaidberarma.github.io/zeroclutter/"><b>Website</b></a> &nbsp;
  <a href="https://github.com/ElhaithemSaidBerarma/zeroclutter/releases/latest/download/ZeroClutter.apk"><b>Download the Android app</b></a> &nbsp;
  <a href="https://elhaithemsaidberarma.github.io/zeroclutter/privacy/"><b>Privacy policy</b></a>
</p>

<p align="center">
  <a href="https://elhaithemsaidberarma.github.io/zeroclutter/#promo"><img src="docs/site/img/promo.webp" width="820" alt="Watch the 32-second promo video"></a>
</p>

<p align="center">
  <img src="docs/site/img/home.webp" width="200" alt="Home">
  <img src="docs/site/img/swipe.webp" width="200" alt="Swiping a photo to the Bin">
  <img src="docs/site/img/dupes.webp" width="200" alt="Duplicates">
  <img src="docs/site/img/garden.webp" width="200" alt="Garden">
</p>

The screenshots are the real app running on a made-up photo library.

## What it does

- **Swipe decks**: photos by month, screenshots, big videos, WhatsApp media, downloads, documents, APKs,
  archives, audio, a random mix and an "unsure" pile. Card order by date, size or random.
- **Safe deleting**: a swipe only queues an item. Everything is deleted in one confirmed batch from the
  Bin, and goes to the phone's trash where Android allows it. Undo, restore, and a "kept" list that can
  resurface old keeps after a chosen time.
- **Duplicates and blurry photos**: finds look-alike photos taken close together and suggests the sharpest;
  tap to choose Keep or Bin, hold to see a photo full screen. Blurry photos get their own deck.
- **Storage map**: a treemap of every folder of shared storage (Android) or of the photo library by month
  and type (iPhone), with drill-down and the biggest files first.
- **Zitouna garden**: an olive tree that grows with a daily goal (50 swipes or 100 MB freed), streaks,
  weekly streak freezes, wilting after missed days and a grove of grown trees.
- **Reminders**: local notifications in three tones (gentle, cheeky, savage), at most one a day, quiet
  hours 22:00-09:00, and automatic back-off when ignored.
- **Stats and sharing**: space freed per week, keep vs delete, streak calendar, badges, and a story-size
  share card that holds totals only.
- **Free + Pro**: 150 deletes a day (a rewarded ad gives 150 more, and the limit survives a reinstall),
  Pro removes the limit and opens Duplicates and Blurry. This is a portfolio project, so Pro is a free demo:
  nothing is charged, and the ads are Google's test ads.
- **Three languages**: English, French and Arabic (right-to-left, Algerian Darija tone, digits 0-9).
- **Two themes**, light and dark, left-handed mode, haptics.

## Privacy by design

No account, no backend, no analytics. Photo and file data never leave the device. The only network calls
are AdMob (only when the user taps "watch an ad", non-personalized), RevenueCat (purchases) and Sentry
crash reports, which are scrubbed of every file path, file name and device name before sending
([`src/utils/scrub.ts`](src/utils/scrub.ts), unit tested). Privacy policy:
[docs/privacy](https://elhaithemsaidberarma.github.io/zeroclutter/privacy/).

## Tech

| Area | Choice |
|---|---|
| App | Expo SDK 58, React Native 0.88 (New Architecture), React 19 with React Compiler, TypeScript strict |
| Navigation | Expo Router (typed routes) |
| UI | NativeWind 4 (Tailwind), Reanimated 4, Gesture Handler, design tokens ported from Stitch mockups |
| Data | SQLite with drizzle-orm (migrations), zustand |
| Media and files | expo-media-library, a custom Kotlin Expo module (`modules/file-scanner`): file listing, folder sizes, trash, PDF/APK/ZIP/RAR/7z previews |
| i18n | i18next, EN / FR / AR with RTL |
| Notifications | expo-notifications (local only) |
| Ads, payments, crashes | react-native-google-mobile-ads, react-native-purchases, @sentry/react-native |
| Builds | EAS Build (Android dev client) |

Pure logic (garden rules, notification planning, daily limit, card order, scrubbing) lives in
`src/utils/` and is covered by unit tests: `npm test`.

## Project structure

```
app/                 screens (Expo Router): tabs Home, Decks, Map, Bin, Garden + swipe, settings, stats...
src/components/      UI pieces (swipe card, treemap, settings rows, share card...)
src/services/        media, files, decks, deleting, garden, notifications, ads, Pro, crash reports
src/db/              drizzle schema, migrations and queries
src/utils/           pure, unit-tested logic
src/i18n/            translations (+ notification messages)
modules/file-scanner native Kotlin module
tools/web-preview/   the app in a browser with sample photos, for screenshots
design/              original Stitch mockups (two themes), the source of every screen
docs/                plan, decisions, progress log, phase tasks, website and privacy page
```

## Run it

```bash
npm install
npx expo start --dev-client      # needs a development build on the phone:
npx eas-cli build --profile development --platform android
npm test                         # unit tests
npx tsc --noEmit                 # type check
```

## How it was built

Planned and built task by task from a written plan (`docs/PLAN.md`, `docs/tasks/`), with every decision
recorded in `docs/DECISIONS.md` and every step logged in `docs/PROGRESS.md`. Screens are ported 1:1 from
Stitch HTML mockups in `design/`.

## Screenshots without a phone

`tools/web-preview` runs the real screens in a browser with a sample photo library. Only the phone's own parts
(media library, file scanner) are replaced. The website's screenshots and recording come from it.

## Status

Finished as a portfolio project. Hidden extra: tap the version in Settings five times for the developer tools.

Possible next steps:

- **Google Play release**: needs a developer account, a closed test, real AdMob ids and RevenueCat products
  (texts and checklists are ready in `docs/store/`)
- **iPhone version**: the code is shared, but it has not been tested on an iPhone

---

Made by **MadebyInfinite**. Contact: ZeroClutter@madebyinfinite.com
