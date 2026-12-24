# Locked decisions

The AI must follow these. Only the owner changes this file.

| # | Decision | Why |
| --- | --- | --- |
| D1 | Expo + React Native + TypeScript, one codebase for Android and iPhone | Ports Stitch HTML easily; cloud builds for iPhone without a Mac |
| D2 | NativeWind for styling, theme tokens via CSS variables | Same Tailwind classes as Stitch; runtime theme switching |
| D3 | **Primary theme: `theme-1-original`.** Its HTML defines every layout. `theme-2-electric-myth` is a second skin (colors, fonts, radii, images only), selectable in Settings. Screens with no Stitch file are created by the AI in the same layout style (owner, 2026-12-21) | Two different layouts would double the work |
| D4 | No backend, no account, no uploads. SQLite on the phone | Privacy promise, zero server cost |
| D5 | Swipe right = keep, left = delete (queued), up = unsure, tap = preview. Left-handed option swaps left/right | Core mechanic |
| D6 | Deletion only from the Bin, one batch, to system trash where it exists | Users must never lose things by accident |
| D7 | Android first. iPhone builds from the same code after Android launch | 87% of Algeria is Android; Apple costs $99/year |
| D8 | Free: 150 deletes/day (+150 per rewarded ad). Pro: $9.99 lifetime or $14.99/year. No weekly plan | Fair pricing is our difference |
| D9 | Languages: English, French, Arabic (RTL) from the first release | Local + global audience |
| D10 | Mascot Zitouna (olive tree). Daily goal 50 swipes or 100 MB. 7 stages. Wilts after 2 missed days, dies after 4 | Garden streak mechanic |
| D11 | Notifications are local only, opt-in, max 1/day (2 if streak at risk), quiet hours 22:00-09:00, back off after 3 ignored | Fun without being spam |
| D12 | Storage map: Android maps all shared storage (needs All files access); iPhone maps the photo library only | Apple doesn't allow file scanning |
| D13 | App name: **ZeroClutter** (store title "ZeroClutter – Swipe Cleaner", 27 chars; was "ZeroClutter: Swipe Photo Cleaner", too long for Play's 30, changed 2026-12-24), package `com.madebyinfinite.zeroclutter` (owner, 2026-12-21). Formerly: app name is not final ("SwipeClean" is taken). Keep the name in one place: `app.config.ts` + i18n key `app.name` | Easy rename later |
