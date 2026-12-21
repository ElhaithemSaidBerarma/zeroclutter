# Phase 0: Project setup

Goal: an empty but correctly configured Expo app that runs on a real Android phone, with themes, languages, database and tabs ready.

## 0.1 Scaffold the Expo app

- The folder already has docs and design files, so scaffold into a temp folder and move it in: `npx create-expo-app@latest _scaffold --template default`, then move everything from `_scaffold/` to the root (don't overwrite CLAUDE.md, AGENTS.md, README.md, docs/, design/, prompts/, .claude/), delete `_scaffold/`.
- Remove the template's example screens and components.
- Install: nativewind + tailwindcss (follow NativeWind's current Expo setup guide), react-native-reanimated, react-native-gesture-handler, expo-media-library, expo-video, expo-image, expo-sqlite, drizzle-orm (+ drizzle-kit dev), zustand, i18next, react-i18next, expo-localization, expo-dev-client, expo-font.
- Create `app.config.ts` with the app name read from one constant (see D13), Android package `com.<yourname>.swipeclean` (ask the owner for the name), permissions for media.
- `eas init`, `eas.json` with profiles development, preview (APK), production.
- Init Git with a proper .gitignore.

Done when:
- [x] `npx expo start --dev-client` runs the app on the owner's Android phone (development build made with EAS or `npx expo run:android`).
- [x] `npx tsc --noEmit` passes.
- [x] First Git commit made.

## 0.2 Theme system (both themes)

- Read `design/README.md`, then `DESIGN.md` (or the HTML) of each theme in `design/`.
- Write `src/theme/themes.ts` with two themes: `electricMyth` and `original`, same token names: colors (`brand`, `surface`, `surface-alt`, `ink`, `ink-muted`, `on-brand`, `keep`, `delete`, `unsure`, `border`), fonts (`display`, `body`, `mono`, `arabic`), radii (`card`, `button`).
- Expose tokens as NativeWind CSS variables with `vars()` and map them in `tailwind.config.js` (`bg-surface`, `text-ink`, `font-display`...).
- `ThemeProvider` + zustand store, choice saved in SQLite settings later (AsyncStorage-free: use expo-sqlite kv or the settings table once 0.4 is done).
- Load fonts with expo-font (download the Google Fonts the designs use into `assets/fonts/`).
- Build a temporary `/dev/theme` screen showing all tokens and both fonts, with a toggle.

Done when:
- [x] Toggling the theme on the dev screen changes colors and fonts instantly.
- [x] No hex color appears outside `src/theme/`.

## 0.3 Languages and RTL

- i18next with `src/i18n/en.json`, `fr.json`, `ar.json`. Default to the phone language, fall back to English.
- Arabic switches layout to RTL (I18nManager + reload). Use the Arabic font token for Arabic.
- Language picker component (used later in onboarding and Settings).

Done when:
- [ ] Switching to Arabic mirrors the dev screen and uses the Arabic font.

## 0.4 Database

- `src/db/schema.ts` with drizzle tables from docs/PLAN.md "Data model sketch": items, decisions, pending_deletes, decks, sessions, settings, folder_sizes, streak_days, trees, notification_log (analysis comes in Phase 6).
- Migrations run on app start. Small typed query helpers in `src/db/queries/`.

Done when:
- [ ] App starts with a fresh database and with an existing one (migration runs once).

## 0.5 Navigation shell

- Expo Router tabs: Home, Decks, Map, Garden, Bin (labels via i18n), plus routes `onboarding/`, `permission`, `swipe/[deckId]`, `paywall`, `settings`, `stats`, `success`.
- Each screen shows only its title for now. Tab bar styled from the primary theme's HTML.

Done when:
- [ ] All tabs and routes open without errors on the phone.
