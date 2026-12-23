# Phase 3: Files and storage map (week 4)

## 3.1 Kotlin file-scanner module (Android)

- Create a local Expo module `modules/file-scanner` (Kotlin). Functions:
  - `hasAllFilesAccess()`, `requestAllFilesAccess()` (opens the MANAGE_EXTERNAL_STORAGE settings page).
  - `listFiles(dirs, extensions?, offset, limit)` → name, path, size, mime, modified, sourceApp (WhatsApp/Telegram/Download/Documents...).
  - `folderSizes(root, depth)` → path, bytes, fileCount; runs off the main thread, emits progress events, can be cancelled.
  - `trashFiles(paths)` → moves to system trash where possible, else deletes; returns which succeeded.
- Skip `Android/data`, `Android/obb` and hidden app folders.
- If the user refuses All files access: fall back to letting them pick a folder (Storage Access Framework).
- Add a short explanation screen before asking (Google reviews this permission).

Done when:
- [x] Listing Download + WhatsApp Documents with 5,000 files takes under 5 s on a mid-range phone.

## 3.2 File cards and Files deck

- Port `swipe-file.html`. PDF: render first page as thumbnail (react-native-pdf or a native PdfRenderer call in the module). Other types: big outline icon by extension.
- Card shows name, size, source app, "untouched X months". "Open" button opens the file with the system viewer.
- Files deck sorted by size, filterable by type (PDF, APK, ZIP, DOC, other).

Done when:
- [ ] Swiping files left and confirming in the Bin removes them; they never reappear.

## 3.3 Storage map (Android)

- `src/components/Treemap.tsx` drawn with @shopify/react-native-skia. Write a squarified treemap layout function in `src/utils/treemap.ts` (unit-test it).
- Data from `folderSizes`, cached in `folder_sizes`; later scans only rescan folders whose modified time changed.
- Port `storage-map.html`: blocks shaded by size (token colors), labels in big blocks, tap = zoom in, breadcrumb = go up, bottom sheet with the folder's biggest files and "Swipe this folder" (opens a deck for that folder).
- First scan shows live progress and can run while the user does other things.

Done when:
- [ ] The map draws 2,000 blocks without stutter and its sizes match the phone's own storage settings within ~5%.

## 3.4 Storage map (iPhone, media only)

- Same Treemap component fed by photo-library sizes grouped by album / month / type (photos, videos, screenshots, live photos).
- Explain on screen that iPhone only allows mapping the photo library.

Done when:
- [ ] Map works in an iOS development build (can be tested later in Phase 5).
