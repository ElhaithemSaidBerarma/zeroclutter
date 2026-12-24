# Phase 6: After launch (month 3+)

Don't start these until the owner says so.

- **Duplicates deck:** perceptual hash (dHash on 9x8 thumbnails) in a background job, group near-duplicates, suggest "keep best" (sharpest, largest).
- **Blurry deck:** Laplacian variance sharpness score on thumbnails.
- **Doc photos deck:** on-device text detection (ML Kit on Android, Apple Vision on iOS) to find receipts, screenshots of text, whiteboards.
- **Garden v2:** grove screen with all grown/dried trees, weeds around the tree = new junk since last clean, animations.
- **Smart notifications:** new junk detected, big files sitting there, storage almost full, weekly recap, tree grown (expo-background-task).
- **Home-screen widget**, video compression, sort-to-album swipe (down).
- **PC version:** Tauri desktop app (Windows/macOS) reusing the design tokens, folder scanner + treemap + swipe.

---

## Approved by the owner on 2026-12-24 ("do all of them")

Phase 5 waits for the store accounts, so these run now. Native parts are Kotlin only (no new library) and go
into ONE EAS build. Still waiting for a later "go": doc photos deck (ML Kit), widget, video compression,
sort-to-album, PC version.

## 6.1 Tree art for Zitouna
- Google Flow images (free): one concept grid → owner picks → 7 stages + wilted + dried from the pick (i2i),
  matching the onboarding illustration style. Saved in `designs/zitouna-tree/`, shipped as webp in `assets/`.
- Garden screen and stage list use them instead of the placeholder icons.

Done when:
- [ ] The garden shows the real tree for each stage, wilted and dried.

## 6.2 Store graphics
- Feature graphic 1024x500 (Flow image without text, "ZeroClutter" added in code/SVG so it is spelled right).
- Screenshots: owner takes them on the phone following `docs/store/screenshots.md`; then frame + caption them.

Done when:
- [ ] Feature graphic in `docs/store/graphics/`, screenshots framed in EN (FR/AR when taken).

## 6.3 Faster storage map
- Kotlin `folderSizesFast`: sums MediaStore.Files sizes per folder (no disk walk) for an instant first map;
  the full walk stays as the accurate rescan (folder times don't change when deeper files grow).

Done when:
- [ ] The map appears in about a second on the phone, and its sizes are close to the full rescan.

## 6.4 Bug-hunt pass
- Read every screen for crashes, empty states, RTL and dark-mode problems; fix what is found; list it in the log.

Done when:
- [ ] Fixes committed and listed; owner finds nothing broken in a full walk-through.

## 6.5 Duplicates deck (from the list above)
- Kotlin `imageSignatures(ids)`: decodes each photo once as a small thumbnail (loadThumbnail on Android 10+,
  BitmapFactory with inSampleSize below), returns a 64-bit dHash and a Laplacian sharpness score. Batches of
  ~200 so JS shows progress and can resume.
- Scores saved in a new table (platform id, modified date, dhash, sharpness); only new or changed photos are
  hashed. Groups = photos whose hashes differ by a few bits, taken close in time.
- Group screen (no mockup: built from the design system): shows the group, suggests the best (sharpest, then
  largest), "Keep best" **queues the others to the Bin** (deletion safety: nothing is deleted there).

Done when:
- [ ] Near-identical photos on the phone are grouped, the suggested best looks right, "Keep best" fills the Bin.

## 6.6 Blurry deck
- Same scores: photos with the lowest sharpness, screenshots left out. Threshold tuned on the owner's photos.

Done when:
- [ ] The blurry deck shows mostly blurry photos on the owner's phone (the threshold looks right).

## 6.7 Garden v2
- Grove screen with every grown and dried tree; weeds around Zitouna = new junk since the last clean (count of
  new photos/screenshots); small animations (Reanimated, reduce-motion respected).

Done when:
- [ ] Grove lists past trees, weeds grow with new junk and disappear after a clean, animations feel smooth.

## 6.8 Smart notifications
- expo-background-task (+ expo-task-manager, its own dependency, now listed in package.json): a periodic task
  counts new screenshots / big files and storage use, then *plans* a message through the same planner (D11: max
  1 a day, quiet hours, back-off, last-5 rule). New messages: "later" copy in NOTIFICATIONS_COPY.md (counts only,
  never names). Weekly recap of space freed. Tree grown message.
- Dev button runs the task now (triggerTaskWorkerForTestingAsync).

Done when:
- [ ] The test button produces the right message at the next allowed time, never two in a day.
