---
name: "Electric Myth"
description: "Editorial Greek-mythology-meets-Swiss-utility design system for Zitouna, a mobile photo, video, and file cleaner."
---

## Overview

**Electric Myth** pairs classical Mediterranean engraving aesthetics with stark, high-contrast Swiss editorial typography. The interface alternates between full-bleed electric cobalt blue hero canvases and warm paper off-white content surfaces, punctuated by razor-thin 1px rules, dot-grid textures, and a single vermilion accent reserved strictly for destructive delete actions.

- **Brand Personality:** Crisp, architectural, mythic yet hyper-functional.
- **Target Audience:** Mobile users reclaiming storage space with speed, privacy, and a daily ritual (tending Zitouna, the olive tree).
- **Design Style:** Editorial magazine layout with 1px structural rules, duotone cobalt halftone engravings, sunburst line rays, zero gradients, zero drop shadows, and zero emoji.

## Colors

The palette is strictly restrained: electric cobalt blue (`#1F1FFF`) for full-bleed hero areas and primary actions on paper, warm paper off-white (`#F3F2EE`) for content areas, deep ink (`#0A0A33`) for text and 1px rules on paper, and pure white (`#FFFFFF`) for text and primary actions on blue. Vermilion (`#FF4B1F`) is used exclusively for delete actions and oversized-file warnings.

- **Electric Cobalt (`cobalt`):** Primary hero background, interactive primary pills on paper, and halftone ink.
- **Warm Paper (`paper`):** Content surface background and secondary surface on cobalt.
- **Deep Ink (`ink`):** Primary text, 1px borders, and structural rules on paper.
- **Pure White (`pure-white`):** Text on cobalt and solid primary pill buttons on cobalt.
- **Vermilion (`vermilion`):** Strictly reserved for delete actions, delete stamps, and oversized-file chips.

```yaml
colors:
  cobalt: "#1F1FFF"
  on-cobalt: "#FFFFFF"
  cobalt-deep: "#0500AB"
  cobalt-mid: "#373CFF"
  cobalt-soft: "#5B63FF"
  cobalt-tint: "#C4C8FF"
  cobalt-wash: "#E0E0FF"
  paper: "#F3F2EE"
  on-paper: "#0A0A33"
  paper-dim: "#E8E6E0"
  ink: "#0A0A33"
  ink-muted: "#454557"
  ink-subtle: "#5E5D6A"
  pure-white: "#FFFFFF"
  vermilion: "#FF4B1F"
```

## Typography

Headings use **Barlow Condensed** (Light 300) at monumental editorial scale (48–72px) with tight line height and a small superscript asterisk (`*`) after major headings. Body copy uses **Inter** at 15px. Technical labels, counters, and navigation tabs use **JetBrains Mono** in uppercase with wide letter spacing, prefixed with `//` or numbered `#01`. Arabic UI copy uses **IBM Plex Sans Arabic** (Light 300).

```yaml
typography:
  display-xl:
    fontFamily: "Barlow Condensed"
    fontSize: 72px
    fontWeight: 300
    lineHeight: 68px
    letterSpacing: -1.5px
  display-lg:
    fontFamily: "Barlow Condensed"
    fontSize: 56px
    fontWeight: 300
    lineHeight: 54px
    letterSpacing: -1px
  display-md:
    fontFamily: "Barlow Condensed"
    fontSize: 48px
    fontWeight: 300
    lineHeight: 46px
    letterSpacing: -0.75px
  headline-lg:
    fontFamily: "Barlow Condensed"
    fontSize: 36px
    fontWeight: 300
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Barlow Condensed"
    fontSize: 28px
    fontWeight: 300
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Barlow Condensed"
    fontSize: 22px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-lg-semibold:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-mono:
    fontFamily: "JetBrains Mono"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 1.1px
  label-mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 10px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 1px
```

## Layout & Spacing

Designed for a 390x844 mobile viewport. Sections alternate full-bleed cobalt blue and warm paper off-white, separated by crisp 1px horizontal rules. Generous whitespace surrounds focal metrics and halftone engravings. Uses an 8px base rhythm with 20px horizontal page padding.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  page-x: 20px
  section-y: 24px
  section-lg: 32px
```

## Elevation & Depth

Flat editorial planes with zero drop shadows and zero gradients. Hierarchy is established exclusively through full-bleed color blocking (cobalt vs. paper), 1px solid ink or white hairline borders, and subtle dot-grid textures.

## Shapes

Cards use a crisp 6px corner radius (`rounded-card`) with 1px solid borders. Primary action buttons are full pills (`rounded-pill`). Status chips and tags use a 4px radius (`rounded-sm`).

```yaml
rounded:
  none: 0px
  sm: 4px
  card: 6px
  pill: 9999px
```

## Motion & Micro-interaction

Swipe gestures feel taut and physical: cards tilt smoothly on drag and snap with a crisp 180ms ease-out transition. Stamps (`KEEP`, `DELETE`) fade in proportionally to drag distance.

```yaml
motion:
  card-snap:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  tap-feedback:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
```

## Voice & Content Strategy

Direct, dry, and mythic. Short imperative phrases, technical mono prefixes (`// RIGHT KEEPS. LEFT DELETES.`, `// NOTHING IS UPLOADED`), and transparent byte counts. Sentence case for headings and buttons; uppercase for mono labels and bottom navigation tabs (`HOME`, `DECKS`, `MAP`, `GARDEN`, `BIN`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **List** → `@components/list.html` — `list-single`, `list-two-line`, `list-leading-icon`, `list-trailing-action`, `list-interactive`, `list-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

## Do's and Don'ts

- **Do** use Tailwind classes from `tailwind.config.js` only — no custom `<style>` blocks for layout or colors.
- **Do** keep `vermilion` (`#FF4B1F`) strictly for delete actions, delete stamps, and oversized-file warnings.
- **Do** place a small superscript asterisk (`*`) after major headings and hero numbers.
- **Don't** use gradients, drop shadows, blurs, or emoji anywhere.
