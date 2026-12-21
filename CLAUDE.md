# SwipeClean — instructions for the AI coder

You are building **SwipeClean** (working title), a phone app that cleans photos, videos and files with a Tinder-style swipe: **right = keep, left = delete, up = unsure**. One codebase for Android and iPhone. Everything runs on the phone. There is no backend.

Read these before any work, in this order:

1. `CLAUDE.md` (this file): rules that always apply.
2. `docs/DECISIONS.md`: choices that are locked. Don't change them without asking.
3. `docs/PROGRESS.md`: what is done and which task comes next.
4. The task file for the current phase in `docs/tasks/`.
5. `docs/PLAN.md`: the full product plan. Read the sections the task needs.

## How we work

- Do **one task at a time** from `docs/PROGRESS.md`. Don't start the next task until the person says so.
- Before you write code for a task, say in a few lines what you will change and which files.
- When a task is finished: check it against its "Done when" list, tick it in `docs/PROGRESS.md`, add one line to the log at the bottom of that file, and tell the person how to test it on the phone.
- If something in the plan is impossible or a bad idea, stop and say why. Don't quietly do something else.
- Keep changes small. Don't refactor code the task doesn't touch.
- The person is a solo developer who relies on you. Explain errors in plain words, and give the exact command to run.

## Tech stack (locked, see docs/DECISIONS.md)

| Need | Use |
| --- | --- |
| App | Expo (latest SDK), React Native, TypeScript (strict) |
| Screens | Expo Router (file-based, `app/` folder) |
| Styling | NativeWind (Tailwind classes) + theme tokens in `src/theme/` |
| Swipe | react-native-gesture-handler + react-native-reanimated |
| Photos/videos | expo-media-library, expo-video |
| Files (Android) | local Expo module in Kotlin: `modules/file-scanner` |
| Files (iPhone) | expo-document-picker (user picks a folder) |
| Storage map | @shopify/react-native-skia + our own squarified treemap function |
| Database | expo-sqlite + drizzle-orm (schema in `src/db/schema.ts`) |
| State | zustand |
| Payments | react-native-purchases (RevenueCat) |
| Ads | react-native-google-mobile-ads (rewarded ads only) |
| Notifications | expo-notifications (local only) + expo-background-task |
| Languages | i18next + react-i18next + expo-localization: en, fr, ar (RTL) |
| Crashes | @sentry/react-native |
| Builds | EAS Build / EAS Submit (development builds, not Expo Go) |

Install packages with `npx expo install <pkg>` so versions match the SDK. Don't add other libraries without asking.

## Folder layout

```
app/                  screens (Expo Router). One Stitch screen = one file.
  (tabs)/             Home, Decks, Map, Garden, Bin
  swipe/[deckId].tsx  the swipe screen
src/
  components/         shared UI (SwipeDeck, Card, Button, Treemap...)
  theme/              tokens.ts, themes.ts, ThemeProvider.tsx
  db/                 schema.ts, client.ts, queries/
  services/           media.ts, files.ts, decks.ts, deleter.ts, streak.ts, notifications.ts
  store/              zustand stores
  i18n/               en.json, fr.json, ar.json, index.ts
  utils/
modules/file-scanner/ Kotlin Expo module (Android only)
design/               Stitch exports. READ ONLY. Never edit these files.
docs/                 plan, decisions, progress, tasks
```

## Porting the Stitch designs (most important rule)

The designs live in `design/`. Read `design/README.md` for which theme is which.

- The app must look **the same as the Stitch HTML**: same layout, spacing, sizes, text and order of elements. Small changes are fine only where React Native can't do something; say what you changed.
- Port one screen per step. Open the HTML file, then write the screen with NativeWind using the **same Tailwind classes** wherever NativeWind supports them.
- Replace HTML tags: `div` → `View`, `p/span/h1` → `Text`, `button/a` → `Pressable`, `img` → `Image` from `@/components/Image` (expo-image wired for className), `input` → `TextInput`. Text must always be inside `Text`, imported from `@/components/Text` (not react-native): it fixes Arabic line height. Use `ConfirmDialog` instead of `Alert`.
- **Never hard-code colors or fonts in screens.** Use theme tokens (`bg-surface`, `text-ink`, `font-display`...). This is what makes the two themes switchable.
- Images and illustrations from Stitch go into `design/assets/` → copy what the app needs into `assets/images/`.
- After porting a screen, list anything that differs from the HTML.

## Two themes

The app ships with two themes the user can switch in Settings. See `design/README.md` and `docs/DECISIONS.md`.

- Tokens for each theme go in `src/theme/themes.ts` (colors, fonts, radii), read from each theme's `DESIGN.md` or HTML.
- Use NativeWind CSS variables (`vars()`) so switching theme changes tokens at runtime without restarting.
- Screen layouts follow the **primary theme's** HTML. The second theme changes colors, fonts, radii and illustrations, not layouts.

## Safety rules for deleting (never break these)

- Nothing is deleted on swipe. A left swipe only **queues** the item in the bin (`pending_deletes` table).
- Real deletion happens only when the user taps the confirm button on the Bin screen, in **one batch** call.
- Android 11+: use the system trash (MediaStore trash request) so items can be restored for 30 days. iPhone: `MediaLibrary.deleteAssetsAsync` (goes to Recently Deleted).
- Undo must always work for the last swipes in a session.
- Never delete files outside what the user swiped. Never touch `Android/data` or app-private folders.

## Privacy rules

- No photo, video, file name or path ever leaves the phone. No uploads, no cloud AI.
- The only network calls allowed: RevenueCat, AdMob, Sentry (with file paths and names scrubbed). Analytics only if opt-in, counts only.

## Performance rules

- Load media in pages of 200. Never load the whole library into memory.
- The swipe deck renders at most 3 cards.
- Use thumbnails on cards; full resolution only on tap.
- Long scans (storage map, file scanner) run in the background with progress and can be cancelled.
- Test on a cheap Android phone (3 GB RAM) before calling a task done.

## Code style

- TypeScript strict, no `any` unless explained in a comment.
- Function components and hooks. Small files (under ~250 lines).
- All user-facing text goes through i18n (`t('key')`), in all 3 languages. Arabic must work right-to-left.
- Name things in English. Comments only where the code isn't obvious.

## Commands

```
npx expo start --dev-client        # run on phone with the dev build
npx expo install <package>          # add a package
eas build -p android --profile development
eas build -p android --profile preview      # APK for testers
eas build -p ios --profile preview
npx tsc --noEmit                    # type check before saying a task is done
```
