# Progress

The AI ticks a task only when every item in its "Done when" list is true, then adds a line to the log.
Current task = the first unticked one.

## Phase 0: Setup (docs/tasks/phase-0-setup.md)
- [x] 0.1 Scaffold the Expo app
- [x] 0.2 Theme system (both themes)
- [x] 0.3 Languages and RTL
- [x] 0.4 Database
- [x] 0.5 Navigation shell

## Phase 1: Core photo swipe (docs/tasks/phase-1-core-swipe.md)
- [x] 1.1 Onboarding and permission screens
- [x] 1.2 SwipeDeck component
- [x] 1.3 Photo swipe screen
- [x] 1.4 Decisions and undo
- [x] 1.5 Bin, batch delete, success screen
- [x] 1.6 Basic Home + first tester build (starts the 14-day closed test)

## Phase 2: Videos and decks (docs/tasks/phase-2-videos-decks.md)
- [x] 2.1 Video cards
- [x] 2.2 Deck engine and Decks screen
- [x] 2.3 Home dashboard with real data

## Phase 3: Files and storage map (docs/tasks/phase-3-files-map.md)
- [x] 3.1 Kotlin file-scanner module
- [x] 3.2 File cards and Files deck
- [x] 3.3 Storage map (Android)
- [x] 3.4 Storage map (iPhone, media only) (code only; iPhone test in Phase 5)
- [x] 3.5 Delete options + first-setup onboarding page

## Phase 4: Pro, garden, notifications, polish (docs/tasks/phase-4-pro-garden-polish.md)
- [ ] 4.1 Payments and paywall
- [ ] 4.2 Rewarded ads
- [x] 4.3 Zitouna garden
- [x] 4.4 Local notifications
- [x] 4.5 Stats, settings, share card
- [x] 4.6 Crash reports and store prep
- [ ] 4.7 Daily limit survives reinstall
- [x] 4.8 Kept items screen + show-kept-again timer
- [x] 4.9 Card order (size / date / random) + Random mix deck

## Parked for later (owner, 2026-12-24)
**2027-01-01: no Google Play release planned. ZeroClutter is a portfolio project, so the store items below stay parked.**

Not blocking the next phases. Come back to these when noted:
- 4.1 purchases: needs the Google Play developer account ($25). Then add RevenueCat products (library already installed), only `src/services/pro.ts` changes. Test purchase + restore after reinstall.
- 4.2 rewarded ad: re-test on build 78ddb0bc (retry for "Unable to obtain a JavascriptEngine" added). Tick when the test ad gives +150 exactly once. Real AdMob ids need the account.
- 4.7 daily limit after reinstall: use 150 deletes, uninstall, reinstall, grant All files access: the limit must still be reached.
- Production Sentry stack traces: SENTRY_AUTH_TOKEN as EAS secret + remove `disableAutoUpload` in app.config.ts before the first store build.

## Phase 5: Launch (docs/tasks/phase-5-launch.md)
- [ ] 5.1 Android public launch
- [ ] 5.2 iPhone launch

## Phase 6: After launch, started early (docs/tasks/phase-6-later.md, owner approved 2026-12-24)
- [x] 6.1 Tree art for Zitouna
- [x] 6.2 Store graphics
- [x] 6.3 Faster storage map
- [x] 6.4 Bug-hunt pass
- [x] 6.5 Duplicates deck
- [x] 6.6 Blurry deck
- [x] 6.7 Garden v2
- [x] 6.8 Smart notifications

## Log
<!-- one line per finished task: date, task, short note -->
- 2026-12-21 · 0.1 · Expo SDK 58 + NativeWind 4, EAS dev build (cloud), app renamed ZeroClutter (com.madebyinfinite.zeroclutter), Original set as primary theme; tested on owner's phone via tunnel (`npx expo start --dev-client --tunnel`)
- 2026-12-21 · 0.2 · Tokens follow Original names (bg-surface, text-on-surface…); Electric Myth mapped to same slots + a dark palette we designed; 11 font files; choice saved in expo-sqlite kv; tested on phone
- 2026-12-21 · 0.3 · i18next en/fr/ar, phone language default; Arabic = RTL via I18nManager + app restart behind a rounded ConfirmDialog; Arabic fonts per role; shared Text fixes Arabic line height
- 2026-12-21 · 0.4 · drizzle schema 10 tables, migrations run on start (packed by scripts/build-migrations.js, `npm run db:generate`), query helpers; launch counter verified on phone across restarts
- 2026-12-22 · 0.5 · 5 tabs (Home, Decks, Map, Garden, Bin) per Original's 5-tab nav; Stats opens from Home; all routes open on phone (placeholders)
- 2026-12-23 · 1.1 · Onboarding (3 slides, Original) + permission + our 'access off' state; first-launch flag; slide 3 got a Flow illustration (owner request); cards fit screen height
- 2026-12-23 · 1.2 · SwipeDeck (gesture-handler 3 + Reanimated 4, UI-thread only): tilt, stamps + coloured border, fly-off/spring-back, buttons, left-handed; 100-card test screen passed on phone. expo-haptics added but vibrates only after the next batched rebuild
- 2026-12-23 · 1.3 · Photo swipe screen (legacy getAssetsAsync, 200/page newest first, skip decided, date/size chips, #NNN counter, tap preview; decks all + month:YYYY-MM). Phone: ~2,700 photos, first card 427 ms (only the first 200-photo page loads before the first card, so the time stays about the same with more photos)
- 2026-12-23 · 1.4 · Decisions + bin queue saved on each swipe, unlimited session undo (card flies back), Unsure deck, live bin badge. Owner said go
- 2026-12-23 · 1.5 · Bin (grid, restore, total), one-dialog move to system trash via local module modules/file-scanner (MediaStore.createTrashRequest), success screen, bin tab badge. Tested on phone: photos land in the trash, cancel keeps the Bin
- 2026-12-23 · 1.6 · Home port (storage ring, GB freed, continue card, smart-deck placeholders). New dev build + production AAB built. Google Play closed test SKIPPED by owner for now (AAB kept on EAS)
- 2026-12-23 · 2.1 · Video cards: only the top card plays (muted loop, tap toggles sound), player released when the card leaves, duration/size chips (red > 100 MB), videos deck. Phone: works
- 2026-12-23 · 2.2 · Deck engine in code (all, month, screenshots, WhatsApp, big videos, unsure; files soon; PRO locked) + Decks screen with cached counts/sizes/progress and By month. Sizes remembered, background warm-up from Home, skeleton + fade-in for smooth opening. Native size-sorted query planned for the 3.1 rebuild
- 2026-12-23 · 2.3 · Home deck row with real sizes from the deck engine (opens decks / PRO), streak chip placeholder; deck loading uses an infinity loader that fades out over solid cards
- 2026-12-23 · 3.1 · file-scanner module (all files access, listFiles, folderSizes, trashFiles, media by size) + explanation screen + folder-picker fallback; built in EAS (arm64 dev APK), owner confirmed on phone (exact timing not reported)
- 2026-12-23 · 3.2 · Files deck (size order, PDF/APK/ZIP/DOC/Other chips) + Music & voice notes deck (owner), file cards with previews made ahead (PDF page, APK icon/name/version, archive contents, text lines, audio play + seek), Open with system viewer, files in Unsure/Bin with previews, files trashed via IS_TRASHED (restorable) after an in-app confirm. Owner confirmed on phone. RAR/7z/TAR contents wait for the next native build
- 2026-12-23 · plan · Owner added task 3.5: "skip the trash" setting and a first-setup onboarding page (language and main settings)
- 2026-12-23 · 3.3 · Storage map: squarified treemap (unit-tested, 2,000 blocks < 200 ms) drawn with Skia, folder scan with live progress cached in folder_sizes, top 11 folders + Others (softer sqrt sizes so every block has a name), Apps & system block so totals match the phone, zoom/breadcrumb + phone back goes up, biggest-files sheet, Swipe this folder. Owner confirmed on phone. Incremental rescan (only changed folders) waits for the next native build
- 2026-12-23 · 3.4 · iPhone map: photo library as Photos / Videos / Screenshots → months, sizes via asset info (cached), same Treemap and sheet, note that iPhone only allows the photo library. Owner: not tested now; the Done-when box stays open until an iOS dev build in Phase 5
- 2026-12-23 · 3.5 · Skip the trash setting (permanent delete, Bin wording), vibration switch, first-setup onboarding page + Settings rows (language, theme, light/dark, left-handed, vibration, skip trash). Owner confirmed on phone. Phase 3 complete
- 2026-12-23 · 4.1 (part) · Paywall (D8 prices, mockup's $24.99 ignored), free limit 150/day on real deletes with local-midnight reset (unit-tested), Bin deletes biggest first up to the limit then opens paywall, Pro flag stored offline, dev switches. Store purchases blocked: no Play developer account yet
- 2026-12-23 · plan · Owner: no Play/AdMob account and can't pay $25 now (maybe later). 4.2 becomes an ads proof with Google test IDs. Added 4.7 (limit vs reinstall), 4.8 (Kept screen + timer), 4.9 (card order + Random mix). Owner tested 4.1 part: works
- 2026-12-23 · 4.2 · Rewarded ads proof: react-native-google-mobile-ads with Google TEST ids (app.config.ts ADMOB_*; src/services/ads.ts REWARDED_UNIT), non-personalized, reward granted once, only from the limit paywall, hidden for Pro / old builds. Needs dev build 97d765af. Awaiting phone test
- 2026-12-23 · 4.7 · Limit survives reinstall: hidden /storage/emulated/0/.zeroclutter/limit.json (All files access), mergeLimit keeps the higher count (unit-tested). Awaiting phone test
- 2026-12-23 · 4.8 · Kept screen (app/kept.tsx, from Settings), Review again / Move to Bin, "Show kept items again" timer (keep.resurfaceMonths filters old keeps in decidedPlatformIds), dev switch to age keeps 62 days. Awaiting phone test
- 2026-12-23 · 4.9 · Card order setting (deck.order) applied in createDeckLoader (non-newest orders load the whole range), Random mix deck (id 'random'). Awaiting phone test
- 2026-12-24 · 4.8, 4.9 · Owner confirmed on phone (card order, Random mix, Kept). Skia removed (treemap now plain views) after 2 EAS builds died compiling it. Paywall buttons pinned at the bottom
- 2026-12-24 · build · Dev build af0e911a FINISHED without Skia (ads + archive previews included): https://expo.dev/artifacts/eas/cRMvOjlPgndqwxzmhZ8OAg4L-FjxNtMUzR2MyfVp2rs.apk
- 2026-12-24 · 4.3 · Garden built: src/utils/garden.ts engine (11 unit tests, injectable day), state in settings 'garden.state', grove in trees table, swipes counted in recordDecision (first decision only, undo subtracts), MB in markDeleted, Home streak chip. Tree art = stage icons until images exist. 4.2 ad failed on phone ('no ad right now'): dev builds now show the ads library error. Awaiting phone test
- 2026-12-24 · 4.3 · Phone-tested: 50 swipes waters the tree. 4.2 phone error was "Unable to obtain a JavascriptEngine" (Google ads SDK WebView glitch): showRewardedAd now retries that error up to 3 times, 2 s apart
- 2026-12-24 · 4.4 · Owner asked for every remaining native library in one go: installed expo-notifications, expo-background-task, react-native-view-shot, expo-sharing, expo-store-review, @sentry/react-native (disableAutoUpload), react-native-purchases; EAS build 78ddb0bc. Notifications built (rules + tests, settings rows, success pre-prompt, tap routing, log). Build 78ddb0bc FINISHED: https://expo.dev/artifacts/eas/4Plp0pcdnqEaGCQxfyU8aZykdRyQTm6u2oYuACv6M2s.apk. Awaiting phone test
- 2026-12-24 · 4.4 · Owner confirmed (heads-up channel, Arabic 0-9 digits, settings rows fix). 4.5 · Stats screen, settings (confirm delete, folders, quiet hours, privacy, rate, version), share card built. Awaiting phone test
- 2026-12-24 · 4.5 · Owner confirmed. 4.6 · Sentry wiring + scrubbing (tests) and docs/store/ prep written. Waiting: Sentry DSN (free account), contact email, store title choice, hosting the privacy page
- 2026-12-24 · 4.6 · Sentry project madebyinfinite/zeroclutter created via CLI handoff, DSN in src/services/crash.ts, tracing 1.0 dev / 0.1 prod, no replay (privacy). Store title 'ZeroClutter – Swipe Cleaner'. Public repo https://github.com/ElhaithemSaidBerarma/zeroclutter, privacy page live at https://elhaithemsaidberarma.github.io/zeroclutter/privacy/ (GitHub Pages from /docs). Waiting: test crash from the phone
- 2026-12-24 · 4.6 · Done: test crash ZEROCLUTTER-1 arrived with [path]/[file], no user or device name; Sentry project set to not store IP addresses. Before the store build: SENTRY_AUTH_TOKEN as EAS secret + remove disableAutoUpload so production stack traces get source maps
- 2026-12-24 · build · Dev build 138721f5 FINISHED (image index, photo signatures, fast folder sizes): https://expo.dev/artifacts/eas/UartVces3Q35jrvsRZxm2v55SfZ6EzPO4dPwia253qI.apk
- 2026-12-24 · 6.1 · Tree concept grid (designs/zitouna-tree/01-concepts, c1–c4). Waiting: owner's pick
- 2026-12-24 · 6.3 · Storage map shows a quick map from Android's media index first, then the exact walk replaces it. Awaiting phone test
- 2026-12-24 · 6.5 / 6.6 · photo_scores table (migration 0001), photos scored in batches of 100 newest first (dHash + sharpness), look-alike groups (tests), Duplicates screen (Keep best only queues the others in the Bin), Blurry deck (blurriest first, screenshots out, threshold 60 is a first guess). Pro only. Awaiting phone test
- 2026-12-24 · 6.7 · Garden v2: Zitouna sways, weeds = new photos since the last Bin clean (tap opens All photos), Grove screen; animations off with reduce motion. Awaiting phone test
- 2026-12-24 · 6.8 · Background check every ~6 h while reminders are on (custom entry index.ts defines the task): counts only (grown tree, storage %, new screenshots, biggest video, week freed); a smart message replaces one planned nudge, so still max 1 a day. Dev button "Run smart check". Awaiting phone test
- 2026-12-24 · 6.5 / 6.6 / 6.7 / 6.8 · Owner test: Blurry good but slow to open; Duplicates slow and grouped different logos; "See all" missing (no trees yet); smart check said "task unavailable" (wrong label: Android never reports it) but the big-file message popped up. Fixed: look-alikes confirmed by a 16x16 grey shape check (+ same orientation; without grey copies only detailed images with a very close hash), native scoring 4 at a time, scoring starts 8 s after launch for Pro, Blurry list/count from SQL, See all always shown, honest toast. Build 2bd19382 FINISHED: https://expo.dev/artifacts/eas/HWKJmKFkQPBCvGkSHi8fPWAYxvRFCNRJfrcRyyqUdyE.apk
- 2026-12-24 · 6.1 · Owner picked c2. Final + 6 growth stages + wilted + dried generated (designs/zitouna-tree/02-final, 03-stages, nano3 i2i from the final), 512 px webp in assets/images/tree (148 KB). Garden hero, grove cards use them; hero sways from the trunk base. Awaiting phone test
- 2026-12-29 · build · Owner: dev build 2bd19382 stayed white (never fetched the code, nothing in Sentry); older dev build 138721f5 works with the server. Made a standalone preview APK (code inside, test buttons via EXPO_PUBLIC_TEST_TOOLS). First try failed in R8 (missing org.slf4j.impl.StaticLoggerBinder from junrar): added consumer-rules.pro dontwarn rules to the file-scanner module (also needed for store builds). Preview 521616f7 FINISHED: https://expo.dev/artifacts/eas/oBQZskiw7NWne0bwuVQ32sLggCErDUbRoCm_Yk_WbP8.apk
- 2026-12-29 · 6.5 · Owner: standalone APK works. Duplicates froze on open and on back; owner wants to choose what to delete. Fixed: light query + grey copies only for close candidates, groups cached until new scores, screen draws first, Decks stats use the cache only; per-photo Keep/Bin toggle (default: keep the best). Smart check toast now shows what it measured. App logo concepts in designs/app-logo/01-concepts (waiting for pick). Preview 5f8a21b7: https://expo.dev/artifacts/eas/_v9b26rrmOgjEkhF0l_sbLOgoEDvsIeSzdTmIjpl9LE.apk
- 2027-01-01 · 6.2 · App logo: owner picked E2 (photo swiped by a soft 3D hand), centred. Built by designs/app-logo/07-final/build.py from art-1.jpg: icon.png, adaptive foreground/background/monochrome, splash (120 dp), favicon, notification icon (was Expo's default), play-store-512.png. Preview fd6611d9: https://expo.dev/artifacts/eas/2VdFBpL-MHtyPS7KfL_wJWsIcIvYs5ZjDhfGMIvDHLY.apk Awaiting phone test
- 2027-01-01 · owner · "The app looks great": phase 6 ticked. Portfolio project, no Google Play. Asked for: hold a photo to see it, developer tools behind 5 taps on the version, opening screen with name + infinity loader, landing page; video later with a skill the owner will name
- 2027-01-01 · app 1.0.0 · PhotoViewer (Duplicates, Bin, Kept), app/dev/tools, LaunchScreen, CrashScreen + ErrorBoundary, free Pro demo on the paywall (no fake widget line any more), new first welcome picture (the old one showed a dating profile), Doc photos deck removed (never built). Bug hunt with tools/web-preview (real screens in a browser, EN/FR/AR, light/dark, both themes): locked Pro decks said "Coming soon", Duplicates stuck on "Counting", deck tiles not reacting to Pro, "1 items", grove last row stretched, "none found" flash, French vous/tu mix. APK: preview build fec4cec1, published as GitHub release v1.0.0. Not yet tested on the phone
- 2027-01-01 · website · docs/index.html + docs/site (GitHub Pages): swipeable deck, recording of the real app, screenshots, privacy, tech. Feature graphic in designs/store
- 2027-01-01 · promo video · Owner named the skill: bang-motion (installed in ~/.claude/skills). 32 s, 1920x1080, 60 fps: photos pile up, the phone swallows them, the logo's hand swipes (each swipe colours the world), look-alikes, Bin, the decimal point becomes Zitouna's seed, the phone folds into the icon. Source in designs/promo-video (index.html, src/prepare.py, src/sound.py, src/render.py); the MP4 stays out of git. Approved by the owner
- 2027-01-01 · finished · Promo video on the website (docs/site/img/promo.mp4). **The project is finished** as a portfolio piece. Open, only if wanted: the owner's phone test of 1.0.0, a vertical cut of the promo, buying the contact domain. Parked items above need store accounts
