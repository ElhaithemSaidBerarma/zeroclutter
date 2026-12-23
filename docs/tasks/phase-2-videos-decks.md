# Phase 2: Videos and decks (week 3)

## 2.1 Video cards

- Port `swipe-video.html`. Use expo-video: muted autoplay on the top card only, tap to unmute, duration and size chips (size chip uses the `delete` color when over 100 MB).
- Pause and release players for cards that leave the screen (memory!).

Done when:
- [x] Swiping through 50 videos doesn't grow memory or crash on a 3 GB RAM phone.

## 2.2 Deck engine and Decks screen

- `src/services/decks.ts`: a deck = a saved filter + sort (`decks` table). Built-in decks: By month, Screenshots (screenshot album / media subtype), Biggest videos (sort by size desc), WhatsApp media (album/path contains WhatsApp), Unsure, Files (Phase 3), Duplicates / Blurry / Doc photos (Phase 6, show as locked PRO).
- Each deck reports item count and total size (cached, refreshed in the background).
- Port `decks.html`.

Done when:
- [x] Every built-in deck opens the swipe screen with the right items.

## 2.3 Home dashboard with real data

- Storage bar, GB freed total, current deck to continue, horizontal deck row with real sizes, streak badge placeholder (Phase 4).

Done when:
- [x] Numbers on Home match the Decks screen and the Bin.
