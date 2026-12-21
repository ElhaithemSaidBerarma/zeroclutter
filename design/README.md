# Designs (Stitch exports)

**The AI must never edit files in this folder.** It reads them and ports them into the app.

## Two themes

| Folder | Theme | Role |
| --- | --- | --- |
| `theme-2-electric-myth/` | Electric Myth (cobalt blue + paper, thin condensed headings, halftone Greek engravings, mono labels) | **Primary.** Its HTML defines every screen's layout |
| `theme-1-original/` | The first Stitch theme | Second skin: colors, fonts, radii, images. Selectable in Settings |

To make the original theme the primary one instead, change decision D3 in `docs/DECISIONS.md`.

## What to put in each theme folder

- `DESIGN.md` from Stitch (design tokens), if you have it.
- One HTML file per screen, using these names (missing ones are fine, the AI will tell you):

| File | Screen |
| --- | --- |
| `onboarding-1.html`, `onboarding-2.html`, `onboarding-3.html` | Onboarding slides |
| `permission.html` | Photo access request |
| `home.html` | Home dashboard |
| `swipe-photo.html` | Swipe screen, photo card |
| `swipe-video.html` | Swipe screen, video card |
| `swipe-file.html` | Swipe screen, file card |
| `decks.html` | Decks list |
| `storage-map.html` | Storage map (treemap) |
| `garden.html` | Zitouna garden / streak |
| `bin.html` | Review bin |
| `success.html` | Success after deleting |
| `stats.html` | Stats |
| `paywall.html` | Pro paywall |
| `settings.html` | Settings |

- Screenshots (PNG) of each screen with the same names are very helpful: the AI compares its result to them.

## Images

Put illustrations, engravings and tree stages in `design/assets/` (e.g. `tree/stage-1.png` ... `stage-7.png`, `tree/wilted.png`, `tree/dried.png`, `onboarding-1.png`).
