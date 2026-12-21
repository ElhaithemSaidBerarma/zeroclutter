# SwipeClean development plan

Dec 17, 2026 · @Aube Infinite

## Summary

Build one Expo (React Native) app for Android and iPhone that lets people clean photos, videos and document files with a Tinder-style swipe: right keeps, left deletes. Everything runs on the phone, with no account and no uploads. Ship Android first in about 6 to 8 weeks of solo + AI-coder work, then iPhone right after from the same code. Make money with a free tier plus a fair one-time Pro unlock, not the weekly subscriptions that dominate this category.

**Working title:** SwipeClean. Sever

al App Store apps already use that name, so pick a unique one before launch. Candidates to check in both stores: *Nadif* (Arabic for “clean”), *Tidyswipe*, *Keepr*.

## Concept and value proposition

Phones fill up with screenshots, WhatsApp media, duplicate shots, huge videos and forgotten PDFs. Gallery apps make deleting slow and boring. Swiping one item at a time turns it into a 5-minute game.

**Value proposition:** “Free up gigabytes in minutes by swiping. Photos, videos and files, all in one place, 100% on your phone, no weekly subscription.”

Three things make it different from the dozens of existing swipe cleaners:

1. **Files too, not only the gallery.** Swipe through Downloads, PDFs, APKs and WhatsApp/Telegram documents (Android), plus document photos such as receipts and screenshots (both platforms). No swipe cleaner found does files.
2. **Smart decks instead of one endless camera roll.** Pre-filtered stacks: Screenshots, WhatsApp junk, Biggest videos, Duplicates, Blurry, Old downloads, Doc photos. Users start where the gigabytes are.
3. **Fair and local.** Free core swiping, a one-time Pro price, no forced weekly plan, Arabic, French and English with right-to-left layout, and fast on budget Android phones.

## Target users and personas

The core user has a phone that is always “storage almost full” and no patience for gallery apps. Android is the first market: it holds 87.4% of mobile use in Algeria ([StatCounter, Nov 2026](https://gs.statcounter.com/os-market-share/mobile/algeria)), and budget phones with 32 to 64 GB fill fastest.

| Persona | Phone and situation | Main pain | What wins them |
| --- | --- | --- | --- |
| **Amina, 21, student** | Budget Android, 64 GB, always full | WhatsApp groups dump thousands of images, stickers and voice notes | WhatsApp junk deck, Arabic/French UI, free tier that really works |
| **Karim, 34, parent** | iPhone 128 GB, iCloud full | Thousands of near-duplicate kid photos and long videos | Duplicates deck, Biggest videos first, safe undo |
| **Sara, 27, freelancer** | Android, Downloads folder is a mess | Old PDFs, invoices, APKs and screenshots of documents | Files deck, doc-photo detection, sort by size and age |
| **Global casual user** | Any phone, English | Wants a quick, satisfying cleanup | Gamified stats (“8.2 GB freed”), streaks, fair one-time price |

Amina and Sara drive the Android launch. Karim and global users are the paying audience once the iPhone version ships.

## Competitor scan

The swipe mechanic is not new: the iPhone App Store has dozens of swipe cleaners, and the big ones charge weekly subscriptions. Android has very few, all small, and nobody swipes through files.

| App | Platform | What it does | Price model | Weak spot to attack |
| --- | --- | --- | --- | --- |
| [Slidebox](https://apps.apple.com/us/app/id1597042513) | iPhone | Swipe to delete or sort into albums, compare similar shots | Sub about $2.99/week or $24.99/year, lifetime option | Videos locked behind Premium, no files |
| [Swipewipe](https://apps.apple.com/kh/app/id1583884012?l=en-gb) (MWM) | iPhone (iOS 18+) | Swipe keep/delete, month view, On This Day, photo map, AI enhance | Weekly plans $3.99 to $9.99, yearly $79.99 | Ads in free version are a top complaint, expensive |
| [CleanMyPhone / Gemini Photos](https://apps.apple.com/sg/app/id1277110040) (MacPaw) | iPhone | Duplicates, similar, blurry, screenshots, big videos, compress | 3-day trial then subscription | Reviews criticise subscription-only pricing; no swipe flow |
| [Keepsy](https://play.google.com/store/apps/details?id=com.keepsy) | Android | Swipe photos/videos, folders, WhatsApp/Telegram sources, recycle bin, on-device | Not listed | Tiny (100+ downloads), no files, no smart detection |
| Many clones (Swipe & Delete, PicWipe, Swipee, CleanSwiper...) | Mostly iPhone | Basic swipe keep/delete | Weekly subs + ads | Look alike; Apple may treat new clones as spam (guideline 4.3) |
| Files by Google | Android (preinstalled) | Junk, duplicates, large files suggestions | Free | Not fun, list-based, no swipe or streaks |

### How SwipeClean differentiates

- **Photos + videos + files in one swipe flow.** Real document files on Android; doc-photo detection on both.
- **Smart decks** that start with the biggest wins, instead of the whole camera roll from the start.
- **Honest pricing:** no weekly plans, generous free tier, one-time Pro. This is the most repeated complaint in competitor reviews.
- **Android-first and MENA-ready:** Arabic (RTL), French, English, smooth on low-end phones, small app size.
- **Safety:** pending-delete bin, undo, and one final review before anything is removed.

Sources: store listings linked in the table, opened 2026-12-17.

## MVP feature list

The MVP is the swipe flow for photos, videos and files, made safe with a pending-delete bin, plus four smart decks. Everything else waits until real users ask.

### Must have (launch)

- Swipe card: right = keep, left = delete, up = “unsure” (review later), tap = full-screen preview; buttons for the same actions (accessibility).
- Undo last swipe, unlimited within a session.
- **Pending-delete bin**: deletions are queued, then the user reviews a grid and confirms once. Android 11+ moves them to the system trash (30-day restore); iPhone sends them to Recently Deleted (30 days).
- Videos: autoplay muted on the card, size and length badge, “Biggest first” order.
- Files (Android): Downloads, Documents, WhatsApp/Telegram documents; card shows icon or PDF first-page thumbnail, name, size, age, source app.
- Smart decks: All by month, Screenshots, Biggest videos, WhatsApp media, Files. Plus the Storage map: a WizTree-style treemap of where space goes; tap a block to swipe that folder (details below).
- Home dashboard: storage used/free, space freed so far, items reviewed. Zitouna garden: an olive tree that grows with a daily cleaning streak and wilts if you skip. Up to 2 playful local reminders a day (daily nudge, streak at risk).
- Remember decisions so kept items never come back.
- Languages: English, French, Arabic (RTL).
- Free tier + Pro unlock (see Monetization), rewarded ad as an optional bonus.

### Should have (first 1 to 2 updates)

- Duplicates and near-duplicates deck (on-device image hashing) with “keep best” suggestion.
- Blurry photos deck (sharpness score).
- Doc photos deck: receipts, screenshots of text, whiteboards (on-device text detection).
- iPhone files: user picks a folder in the Files app and swipes through it.
- Grove of fully grown trees, streak freezes, badges, shareable “I freed 6 GB” card. Smart notifications: new junk detected, storage almost full, weekly recap.
- Home-screen widget showing space to free.

### Later

- Video compression instead of delete.
- Sort-to-album swipe (down = move to album).
- Large-file finder across the whole phone, old APKs, voice notes.
- Cloud-aware cleaning (Google Photos / iCloud: “already backed up” badge).
- PC version (Windows/macOS) and phone-to-PC handoff, see Phase 6.

## Storage map, garden and notifications

These three features turn the cleaner into a daily habit. The map shows where the space is, the garden rewards coming back, and the notifications bring people back. The core of all three ships in the MVP; the richer versions come in the first updates.

### Storage map (like WizTree)

A treemap: each rectangle is a folder or file type, sized by how much space it takes, so the biggest offenders jump out. Tap a block to zoom into it; tap “Swipe this folder” to clean it card by card.

|  | Android | iPhone |
| --- | --- | --- |
| What it can map | The whole shared storage: DCIM, WhatsApp, Telegram, Download, Documents, Movies, Android/media | Only the photo library (by album, month and type); Apple doesn’t let apps scan the phone’s files |
| How | The Kotlin file module walks folders in the background and stores sizes in SQLite; the map draws with react-native-skia using a squarified treemap layout | Sizes from expo-media-library, same map component |
| Permission | “All files access” (already needed for the Files deck) | Photo access |
| When | MVP, Phase 3 (adds about 3 to 4 days) | MVP, media-only version |

Scanning tens of thousands of files can take a while on cheap phones, so the first scan shows live progress, and later scans only check folders that changed.

### Zitouna garden (streak, like Forest)

Forest grows a tree while you focus. Here, an olive tree named Zitouna grows while you keep a cleaning streak. The daily goal is small: 50 swipes or 100 MB freed, whichever comes first.

- **Grows:** every day the goal is met, Zitouna moves up one of 7 stages (seed, sprout, sapling, young tree, flowering, olives, full tree). At stage 7 it is planted in your grove and a new seed starts.
- **Wilts:** skip 2 days and the leaves droop; skip 4 and the tree dries out and the streak resets. A dried tree stays in the grove as a stump, Forest-style.
- **Saves:** 1 free streak freeze per week; watching a rewarded ad earns one more. Pro users get 2 a week.
- **Weeds (bonus idea):** new junk since the last clean (fresh screenshots, WhatsApp media) shows as weeds around the tree. Pulling them means swiping them. This ties the game to real clutter.

**Other ideas considered:** a dust-bunny pet that gets cleaner as you clean, or an aquarium that turns murky with junk. The olive tree fits the Greek look, has a local name, and works like Forest, so it is the recommendation.

**When:** MVP gets the 7 tree stages as static halftone images, the streak and the wilt states (Phase 4). The grove, freezes, weeds and animations come in the first update.

### Playful notifications (like Duolingo)

All notifications are **local**: the phone schedules them itself with expo-notifications, so there is still no server and no data leaves the phone. Zitouna “speaks” in each one.

Rules: off until the user opts in after their first clean; at most 1 a day (2 if the streak is at risk); quiet hours 22:00 to 09:00; if 3 in a row are ignored, drop to one a week. Users pick a tone in Settings: Gentle, Cheeky or Savage.

| Trigger | Sample (English) | When |
| --- | --- | --- |
| Daily nudge at the user’s chosen time | “Zitouna is thirsty. 50 swipes and she’s good for today.” | MVP |
| Streak at risk (evening, goal not met) | “Your 12-day streak ends at midnight. 2 minutes of swiping saves it.” | MVP |
| Tree wilting (Savage tone) | “Zitouna’s leaves are falling. She believed in you.” | MVP |
| New junk detected | “You took 47 screenshots this week. Zitouna has questions.” | Update 1 |
| Big files sitting there | “4.2 GB of WhatsApp videos, just sitting there. Judging you.” | Update 1 |
| Storage almost full | “Your phone is 93% full. One more cat video and... okay, let’s clean.” | Update 1 |
| Weekly recap | “This week you freed 1.3 GB. That’s about 430 photos of your lunch.” | Update 1 |
| Tree fully grown | “Zitouna grew olives! Come plant her in your grove.” | Update 1 |

French and Arabic samples, written for the local audience rather than translated word for word:

- FR: “Ton téléphone déborde. Zitouna aussi a besoin d’air.”
- FR: “47 captures d’écran cette semaine ? On en parle ?”
- AR: "زيتونة عطشانة! 50 سحبة وتكفيها اليوم." (Zitouna is thirsty! 50 swipes are enough for today.)
- Darija: "التيليفون تاعك راهو عامر يا خو، نقّيوه شوية؟" (Your phone is full, bro, shall we clean it a bit?)

“New junk” and “storage full” alerts need a background check every few hours (expo-background-task). Android runs these reliably; iPhone runs them when it decides to, so on iPhone they are best-effort.

## Recommended tech stack

Use **Expo (React Native + TypeScript) with NativeWind**. Stitch exports HTML with Tailwind classes, and NativeWind uses the same Tailwind classes in React Native, so the AI coder can port each screen almost line for line. Expo also builds the iPhone app in the cloud, so no Mac is needed.

| Layer | Choice | Why |
| --- | --- | --- |
| App framework | Expo SDK (latest) + React Native + TypeScript | One codebase for Android and iPhone; AI coders know it very well |
| Styling | NativeWind (Tailwind for RN) | Same class names as Stitch’s HTML, keeps the design identical |
| Navigation | Expo Router | File-based screens, mirrors one Stitch screen = one file |
| Swipe cards | react-native-gesture-handler + Reanimated | 60 fps card drag, rotate and fly-off; custom deck, no abandoned libraries |
| Photo/video access | expo-media-library | Lists assets by date/album, batch delete with one system confirm |
| Video playback | expo-video | Muted autoplay on cards |
| Files (Android) | Small custom Expo module (Kotlin) | Lists Downloads/Documents/WhatsApp files and moves them to trash; AI coder writes it |
| Files (iPhone) | expo-document-picker (folder pick) | Apple allows only folders the user picks |
| Smart detection | On-device: perceptual hash (duplicates), Laplacian sharpness (blurry), ML Kit / Apple Vision text detection (doc photos) | Free, offline, private |
| Local database | expo-sqlite + Drizzle ORM | Fast queries over 50k+ items, typed schema |
| State | Zustand | Simple, small |
| Payments | RevenueCat + Play Billing / StoreKit | One API for both stores; free until $2.5k monthly revenue, then 1% ([pricing](https://www.revenuecat.com/pricing)) |
| Ads | Google AdMob (react-native-google-mobile-ads) | Rewarded ads only, opt-in |
| Crash reports | Sentry (free tier) | Catch crashes on odd Android devices |
| Analytics | PostHog or Firebase, anonymous counts only, opt-in | Keeps the “nothing leaves your phone” promise honest |
| Builds | EAS Build + EAS Submit | Cloud builds for both stores; free tier has a limited number of low-priority builds per month, Starter is $19/month ([Expo plans](https://docs.expo.dev/billing/plans/)) |
| Design | Google Stitch | 350 free generations a month; exports HTML/Tailwind, DESIGN.md, and an MCP server Claude Code can read directly |

Also add @shopify/react-native-skia (draws the storage map treemap) and expo-notifications with expo-background-task (local notifications, no push server). **No backend in the MVP.** All data lives in the on-device database. A small static site (GitHub Pages, free) hosts the privacy policy and landing page.

### Real costs to launch

| Item | Cost | Notes |
| --- | --- | --- |
| Google Play developer account | $25 one-time | Algeria is supported for developer and merchant (selling) accounts ([Google](https://support.google.com/googleplay/android-developer/answer/9306917)) |
| Apple Developer Program | $99 per year | Needed only when the iPhone version ships; needs an international card |
| iPhone builds | $0 to $19/month | EAS free tier first; Starter only if builds queue too long |
| Test iPhone | $0 to used device | Simulator via EAS is possible, but test once on a real iPhone before release |
| Domain (optional) | about $10 per year | GitHub Pages subdomain is free |
| Stitch, Expo, RevenueCat, Sentry, AdMob | $0 at launch | All have free tiers |

**Minimum to launch Android: $25.** Adding iPhone: $99 per year more.

## Architecture overview

The app is a single on-device client: screens read from a small state store, four services talk to the phone’s media and files, and a local SQLite database remembers every decision. Only purchases, rewarded ads and crash reports touch the internet.

*Diagram: Everything runs on the phone; only purchases, ads and crashes use the network (architecture · app layers on the phone, 3 network services)*

On the phone (offline, no account)\
Screens (Expo Router + NativeWind) · Ported 1:1 from Stitch HTML: Home, Swipe, Decks, Bin, Stats, Paywall, Settings\
App state (Zustand) · Current deck, undo stack, pending-delete queue, Pro status\
Media scanner · expo-media-library · photos and videos\
File scanner · Kotlin (Android) · folder pick (iPhone)\
Deck engine · filters, sort by size · smart detection later\
Delete manager · bin, batch delete · to system trash\
Local database (SQLite + Drizzle) · Items, decisions, decks, sessions, settings\
Network (only these) · RevenueCat purchases, AdMob rewarded ads, Sentry crashes. No photo or file is uploaded.

Screens never call the phone’s APIs directly; they go through the services, so the Android-only file module can be swapped for the iPhone folder picker without touching the UI.

## Data model sketch

| Table | Key fields | Purpose |
| --- | --- | --- |
| `items` | id, source (photo / video / file), platform\_id or path, mime, size\_bytes, created\_at, modified\_at, album\_or\_folder, source\_app, duration\_s, width, height | One row per photo, video or file found by the scanners |
| `decisions` | item\_id, decision (keep / delete / unsure), decided\_at, deck\_id | What the user swiped; kept items are hidden from future decks |
| `pending_deletes` | item\_id, queued\_at, status (queued / deleted / restored) | The bin before the final confirm |
| `analysis` (Phase 6) | item\_id, phash, sharpness, has\_text, group\_id | Duplicates, blurry and doc-photo detection |
| `decks` | id, type (month / screenshots / big\_videos / whatsapp / files / duplicates...), filter\_json, is\_pro | Saved filters that build each stack |
| `sessions` | id, started\_at, ended\_at, reviewed\_count, deleted\_count, bytes\_freed | Powers stats, streaks and the share card |
| `settings` | key, value | Language, theme, swipe direction, daily free-delete counter |

Extra tables for the map, garden and notifications: folder\_sizes (path, bytes, file\_count, scanned\_at), streak\_days (date, swipes, bytes\_freed, goal\_met), trees (id, stage, started\_at, ended\_at, status grown or dried), notification\_log (sent\_at, type, opened) for the back-off rule. Pro status comes from RevenueCat and is cached locally, so the app keeps working offline.

## Stitch design prompts

The theme is **“Electric Myth”**, inspired by the look of Nous Research’s [Hermes Agent site](https://hermes-agent.nousresearch.com/): electric cobalt blue alternating with warm off-white paper, tall thin condensed headings, blue halftone engravings of Greek statues, and small monospace `// labels`. It borrows the mood only, not their logo or name. The mascot is **Zitouna**, a little olive tree (the Greek myth look plus an Algerian name).

Create a new Stitch project so the screens share one design system. Paste the style block first, then one screen prompt at a time. Export the HTML and DESIGN.md into `/design` in the repo, or connect Stitch’s MCP server to Claude Code.

**Style block (paste at the start of every prompt):**

```
Mobile app, 390x844, a photo, video and file cleaner where you swipe cards. Theme "Electric Myth".
Colors: electric cobalt blue #1F1FFF as the main background of hero areas; warm paper off-white #F3F2EE for content areas; deep ink #0A0A33 for text on paper; pure white #FFFFFF text on blue. Sections alternate full-bleed blue and paper. Only one extra color: vermilion #FF4B1F, used ONLY for delete actions. Keep = solid white button on blue. Unsure = outlined button.
Typography: headings in a tall, thin condensed sans (Barlow Condensed Light 300 or Saira Extra Condensed), very large (48-72px), tight line height, a small asterisk glyph superscript after big headings. Body in Inter 15px. Small labels in JetBrains Mono, uppercase, letter-spaced, prefixed with // or numbered like #01. Arabic: IBM Plex Sans Arabic Light.
Imagery: duotone blue halftone / dithered engravings of classical Greek marble statues, hands and olive branches, with thin sunburst line rays behind them. Fine 1px rules and dot-grid textures. No gradients, no drop shadows, no emoji.
Shapes: cards with small 6px radius and 1px borders, pill-shaped primary buttons, generous whitespace, editorial magazine layout.
Use Tailwind classes only, no custom CSS. Bottom tab bar on paper with mono labels: HOME, DECKS, MAP, GARDEN, BIN.
```

1. **Onboarding (3 slides):** “Full blue screens. Slide 1: halftone engraving of a marble hand flicking a photo card away with sunburst rays, huge thin heading ‘Swipe to clean’, mono label ‘// RIGHT KEEPS. LEFT DELETES.’ Slide 2: heading ‘Photos, videos, files’, three stacked tilted cards. Slide 3: heading ‘Stays on your phone’, engraving of a locked olive-wood chest, mono label ‘// NOTHING IS UPLOADED’. Thin progress dashes at top, white pill ‘Next’, text link ‘Skip’, language switch EN / FR / AR top right in mono.”
2. **Permission screen:** “Paper background. Heading ‘Let Zitouna look around’ in thin condensed type. Small halftone olive tree illustration in blue. Three numbered rows #01 find big files, #02 nothing leaves your phone, #03 you confirm every delete, separated by 1px rules. Blue pill button ‘Allow access’, text link ‘Choose photos only’.”
3. **Home dashboard:** “Top half blue: huge thin number ‘3.4 GB’ with superscript asterisk and mono label ‘// FREED SO FAR’, a thin horizontal storage bar (used vs free) with mono ‘58.2 / 64 GB’. Small Zitouna olive tree badge with streak ‘12 DAYS’. Bottom half paper: ‘Continue: December 2026, 412 left’ card with white pill ‘Swipe’, then a horizontal row of deck cards with halftone thumbnails: Screenshots 1.2 GB, Big videos 4.8 GB, WhatsApp 2.1 GB, Files 900 MB, Duplicates with a small PRO tag.”
4. **Swipe screen (photo):** “Paper background, mono counter ‘#023 / 412’ and date ‘DEC 2026 · 3.2 MB’ at top. One large photo card with 6px radius and 1px ink border, a second card peeking behind. The card is tilted right with a big thin condensed stamp ‘KEEP’ in cobalt. Bottom: three round buttons: vermilion outlined X (delete), outlined ? (unsure), solid cobalt check (keep). Undo arrow top left, bin icon with count top right.”
5. **Swipe screen (video):** “Same layout as the photo swipe; the card is a video with a thin play/mute control, mono chips ‘2:41’ and ‘486 MB’, the size chip in vermilion because it is large. Card tilted left with stamp ‘DELETE’ in vermilion.”
6. **Swipe screen (file):** “Same layout; the card shows a PDF first-page thumbnail on paper, file name in Inter semibold, mono rows ‘// 4.6 MB’, ‘// FROM WHATSAPP’, ‘// UNTOUCHED 8 MONTHS’, and a text link ‘Open’. Other file types show a big thin outline icon (APK, ZIP, DOCX).”
7. **Decks list:** “Paper background, heading ‘Decks’ with asterisk. A two-column grid of cards, each with a blue halftone thumbnail, mono number #01-#08, deck name in thin condensed type, item count and total size, and a 1px progress line. Duplicates, Blurry and Doc photos carry a small ‘PRO’ tag.”
8. **Storage map:** “Blue header ‘Where your space goes’ and a mono path breadcrumb ‘/ STORAGE / WHATSAPP / MEDIA’. Below on paper, a full-width squarified treemap of rectangles sized by folder size, each in shades of cobalt (larger = darker) with 1px paper gaps, labels inside big blocks (‘WhatsApp 9.8 GB’, ‘DCIM 14.1 GB’, ‘Download 3.2 GB’, ‘Telegram 2.4 GB’). A bottom sheet lists the selected folder’s biggest files with sizes and a white pill ‘Swipe this folder’.”
9. **Garden (streak):** “Full blue screen. Center: a halftone engraving of a young olive tree on a small hill with sunburst rays, labelled ‘Zitouna · stage 3 of 7’. Mono label ‘// 12-DAY STREAK’. A row of 7 day circles (filled = cleaned). A thin progress line ‘Today: 34 / 50 swipes to water’. Below on paper: a small grove of past grown trees as tiny engravings, and a card ‘Streak freeze: 1 left’.”
10. **Review bin:** “Paper background, heading ‘Bin’ with asterisk, grid of thumbnails queued for deletion with thin borders, mono ‘// 1.8 GB WILL BE FREED’. Tap a thumbnail to restore. Sticky bottom vermilion pill ‘Delete 214 items’ and mono note ‘// SYSTEM TRASH KEEPS THEM 30 DAYS’.”
11. **Success screen:** “Full blue. Huge thin ‘1.8 GB’ with asterisk, mono ‘FREED’, halftone engraving of Zitouna growing a new branch with sunburst rays. Row of mono stats: 182 PHOTOS · 9 VIDEOS · 23 FILES. White pill ‘Share result’ (makes a story-size card in the same style), text link ‘Keep cleaning’.”
12. **Stats:** “Paper background. Big thin numbers in a 2x2 grid (GB freed, items reviewed, keep/delete ratio, best streak) separated by 1px rules. A thin cobalt line chart of GB freed by week. Badges as small round halftone medallions: First GB, 1,000 swipes, 7-day streak.”
13. **Paywall:** “Blue screen, halftone olive wreath, heading ‘Pro’ with asterisk. Mono checklist: UNLIMITED DELETES, DUPLICATES, BLURRY, DOC PHOTOS, 2 STREAK FREEZES A WEEK, NO ADS. Two option cards on paper: ‘Lifetime, one payment’ with tag ‘BEST VALUE’ and ‘Yearly’. No weekly plan. Mono links ‘Restore purchase’ and ‘Not now’.”
14. **Settings:** “Paper list with 1px rules and mono section labels // GENERAL, // CLEANING, // NOTIFICATIONS, // ABOUT: language, theme (light paper / dark ink), left-handed swipe, haptics, confirm before delete, folders to scan, notification time, Zitouna’s notification tone (Gentle / Cheeky / Savage), quiet hours, privacy policy, rate app, version.”

After generating, run each screen once with “Same screen in Arabic, right-to-left layout” to check the RTL mirror, and once with “Dark variant: replace paper #F3F2EE with deep ink #0A0A33” for dark mode. If Stitch’s illustrations come out weak, keep its placeholders and generate the halftone engravings separately (any image model with the prompt “blue duotone halftone engraving of a classical Greek marble statue, sunburst line rays, dithered, on #1F1FFF”).

## Milestones and AI-coder tasks

Android can be public in about 7 weeks; the 14-day closed test is the longest single step, so it starts as soon as Phase 1 works and runs in parallel with Phases 2 to 4.

*Diagram: Android ships in about 7 weeks, iPhone 2 weeks later (roadmap · 6 phases, weeks from start)*

Week 0 · Design in Stitch · 12 screens with one style block, export HTML and DESIGN.md\
Weeks 1-2 · Phase 1: Core photo swipe · Expo setup, port screens, swipe deck, undo, pending-delete bin\
Week 3 · Phase 2: Videos and decks · Video cards, Screenshots, Big videos and WhatsApp decks, dashboard\
Week 4 · Phase 3: Files · Android files module, file cards, storage map (treemap)\
Week 5 · Phase 4: Pro, languages, polish · RevenueCat, ads, Zitouna garden, notifications, Arabic RTL, French\
Weeks 3-7 · Phase 5: Closed test, then Android launch · 12+ testers for 14 days, starting from the first working build\
Weeks 8-9 · iPhone launch · Apple account, TestFlight, App Store review\
Month 3+ · Phase 6: Smart decks, then PC version · Duplicates, blurry, doc photos; then a desktop app with the same design

Each task below is written to paste into Claude Code (or DeepSeek) as is. Give the AI one task at a time, with the related Stitch HTML file attached, and test on a real Android phone before the next task.

### Week 0: Design

1. Generate the 12 screens in Stitch (prompts above), export HTML into `/design/<screen>.html` and save DESIGN.md.
2. Create the Google Play developer account ($25) and start recruiting testers.

### Phase 1: Core photo swipe (weeks 1 to 2)

1. “Create an Expo app with TypeScript, Expo Router, NativeWind, Zustand, expo-sqlite with Drizzle. Read `/design/DESIGN.md` and turn its colors, fonts and radii into `tailwind.config.js`.”
2. “Port `/design/home.html` to `app/(tabs)/index.tsx` with NativeWind. Keep layout, spacing and class names identical to the HTML; replace divs with View/Text/Pressable. Use placeholder data.” Repeat for each screen.
3. “Build a SwipeDeck component with gesture-handler and Reanimated: drag, rotate up to 12 degrees, KEEP/DELETE stamps fading in, fly-off over 120 px or fast velocity, buttons that trigger the same animations, haptics. Render only 3 cards at a time.”
4. “Load photos with expo-media-library in pages of 200, newest first, grouped by month. Save each decision (keep/delete/unsure) in SQLite so reviewed items never come back.”
5. “Add undo (stack of last actions) and the pending-delete bin screen. Confirming calls deleteAssetsAsync once for the whole batch; show freed size.”
6. Make a release build with EAS and upload it to the closed test track. **The 14-day clock starts here.**

### Phase 2: Videos and decks (week 3)

1. “Add video cards with expo-video: muted autoplay, tap to unmute, duration and size chips.”
2. “Create decks as saved filters: by month, Screenshots (album/subtype), Biggest videos (sort by size), WhatsApp media (album path). Build the Decks screen from `/design/decks.html`.”
3. “Build the Home dashboard with real storage stats and space freed totals.”

### Phase 3: Files (week 4)

1. “Write a local Expo module in Kotlin that lists files in Download, Documents and WhatsApp/Telegram document folders (name, size, mime, modified date) and deletes a list of files. Request the ‘All files access’ permission with a clear explanation screen; if refused, fall back to a folder picker.”
2. “Render file cards: PDF first-page thumbnail, icon for other types, name, size, source app, age. Add a Files deck sorted by size.” Then: “Build the Storage map from /design/map.html: have the Kotlin module return folder sizes (cached in SQLite, rescan only changed folders), draw a squarified treemap with react-native-skia, tap to zoom, breadcrumb to go back, and a ‘Swipe this folder’ button that opens a deck for that folder. On iPhone, feed the same component with photo library sizes by album.”

### Phase 4: Pro, languages, polish (week 5)

1. “Integrate RevenueCat: Lifetime and Yearly products, paywall from `/design/paywall.html`, restore purchases, 150 free deletes per day, rewarded ad from AdMob adds 150.”
2. “Add i18n (English, French, Arabic) with RTL: mirror layouts, flip swipe hints, use IBM Plex Sans Arabic.”
3. “Add success screen with share card, stats screen, settings, Sentry, onboarding and permission screens.” Then: “Build the Garden screen from /design/garden.html: daily goal (50 swipes or 100 MB), 7 tree stages as images, wilt after 2 missed days, reset after 4, streak stored in SQLite.” Then: “Add local notifications with expo-notifications: opt-in after the first clean, daily nudge at the chosen time, streak-at-risk at 20:00 if the goal isn’t met, quiet hours, back off after 3 ignored, message pools in EN/FR/AR for Gentle, Cheeky and Savage tones.”
4. Store listing in 3 languages, screenshots, privacy policy page, data safety form, permission declarations with a screen recording.

### Phase 5: Launch (weeks 6 to 9)

1. Fix tester feedback, then apply for production access once 14 days with 12+ testers are done; Android public launch.
2. Join the Apple Developer Program, build iPhone version with EAS, test on TestFlight, submit to App Store.

### Phase 6: After launch (month 3+)

1. Smart decks: duplicates (perceptual hash), blurry (sharpness score), doc photos (ML Kit / Apple Vision text detection), iPhone folder picker for files.
2. Streaks, widget, video compression.
3. **PC version:** a Tauri desktop app (Windows and macOS) built from the same Stitch design system, scanning folders for photos, videos and documents with the same swipe flow. Optional later: send a phone cleanup list to the PC.

## Monetization

Recommended model: **freemium with a one-time Pro unlock and an optional yearly plan, plus opt-in rewarded ads.** No weekly plan. Fair pricing is the clearest gap left by competitors charging $4 to $10 a week.

| Tier | What it includes | Price (US) |
| --- | --- | --- |
| Free | All swiping and basic decks (by month, Screenshots, Big videos, WhatsApp, Files), 150 deletes per day, +150 per rewarded ad | $0 |
| Pro Lifetime | Unlimited deletes, Duplicates, Blurry, Doc photos decks, widget, no ads | $9.99 one-time |
| Pro Yearly | Same as Lifetime, for people who prefer a low entry price | $14.99 per year |

- **Regional pricing:** set Algeria and similar markets to about $2 to $3 for Lifetime in Play Console; Google lets you set a price per country.
- **Reality in Algeria:** many local users can’t pay by card, so locally the app earns mostly from rewarded ads and grows by word of mouth; paying users will mostly come from Europe, the Gulf and North America. Write the store listing in English and French from day one.
- **Payouts:** Google Play pays Algeria-based merchants in USD. Before launch, confirm your bank (or a service you can use) can receive the Play and AdMob payments.
- Never interrupt a swipe with a full-screen ad.

## Risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Google Play rejects broad photo or “all files” access | Launch blocked | Position as a gallery/file manager (core use); fill the permission declarations with a short screen recording; fall back to folder picking (Storage Access Framework) for files if “all files” access is refused |
| 12 testers for 14 days rule (new personal Play accounts) | Adds 2+ weeks before public launch ([Google](https://support.google.com/googleplay/android-developer/answer/14151465)) | Recruit 15 to 20 testers (friends, university groups, Reddit tester swaps) in week 1 and start the closed test as soon as the first build works |
| Apple rejects it as a copy of existing apps (guideline 4.3) | iPhone launch delayed | Lead the listing with files, smart decks and Arabic support; unique design, not a clone of Slidebox |
| A user loses photos they wanted | 1-star reviews, trust lost | Pending-delete bin, undo, final review screen, system trash (30 days) |
| Slow on huge libraries (50k+ items) or cheap phones | Bad first impression | Page assets in batches of 200, cache thumbnails, index in the background, test on a 3 GB RAM Android |
| AI-ported UI drifts from the Stitch design | Inconsistent look | Port one screen per task with the HTML attached, compare screenshots side by side before merging |
| Crowded market, hard to get noticed | Few installs | Short swipe videos on TikTok/Reels, Arabic/French store keywords, share card in the app |
| Card payments hard in Algeria | Low local revenue | Ads locally, regional prices, global marketing for paid tier |

## Launch and go-to-market

1. **Week 1:** create the Play developer account, reserve the app name, collect 15 to 20 testers, set up a landing page with a waitlist.
2. **Closed test (14+ days):** ship the first working build to testers, fix crashes, gather 5 to 10 quotes for the store listing.
3. **Store listing:** English, French and Arabic; screenshots showing the swipe, the files deck and “GB freed”; a 20-second video.
4. **Android public launch:** post on Reddit (r/androidapps, r/Android), Algerian and MENA Facebook groups, Product Hunt.
5. **Content loop:** 3 short videos a week (“I deleted 4,000 photos in 10 minutes”, before/after storage), the in-app share card feeds the same loop.
6. **iPhone launch** 2 to 4 weeks after Android, with the same listing angle.
7. **Ask for ratings** only right after a success screen (big GB freed).

## Success metrics

| Metric | Target for the first 3 months |
| --- | --- |
| Installs | 10,000 (Android) |
| Day-1 / Day-7 / Day-30 retention | 40% / 20% / 8% |
| Median space freed per user in first session | 500 MB or more |
| Items reviewed per session | 150 or more |
| Undo rate | Under 5% of swipes (higher means the cards are confusing) |
| Free to Pro conversion | 2 to 4% of active users |
| Crash-free sessions | 99.5% or more |
| Store rating | 4.5 or higher |
