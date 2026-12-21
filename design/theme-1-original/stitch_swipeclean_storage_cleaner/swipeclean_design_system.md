---
name: "SwipeClean Design System"
description: "Playful, tactile mobile utility design system for SwipeClean with dual light/dark surfaces, rounded 24px cards, and high-contrast mint, coral, and amber action tokens."
---

## Overview

SwipeClean is a playful, fast, privacy-first mobile photo and file cleaner. The interface feels tactile, encouraging, and light on its feet—turning the chore of clearing phone storage into a quick, satisfying card-swiping ritual.

The visual style blends **Modern Tactile Utility** with **Clean Minimalism**: generous 24px card radii, soft ambient shadows, crisp tabular storage metrics, and unmistakable semantic action colors (mint for keep, coral for delete, amber for unsure). Every interactive element maintains a minimum 48px touch target for effortless one-handed thumb use.

## Colors

SwipeClean pairs neutral, low-glare backgrounds (`#F7F8FA` in light mode, `#0F1115` in dark mode) with three signature action hues:

- **Keep (`#2EE59D`):** Vibrant mint green used for positive keep actions, storage freed progress, and confirmation badges, paired with deep forest `#002112` text for high-contrast legibility.
- **Delete (`#FF5A5F`):** Crisp coral red reserved strictly for delete actions, destructive bin confirmations, and oversized file alerts.
- **Unsure (`#FFB020`):** Warm amber for "decide later" / unsure actions and warning highlights.

```yaml
colors:
  keep: "#2EE59D"
  on-keep: "#002112"
  delete: "#FF5A5F"
  on-delete: "#1A0002"
  unsure: "#FFB020"
  on-unsure: "#291800"
  sky: "#7CC4FA"
  on-sky: "#082032"
  lavender: "#C4B5FD"
  on-lavender: "#1E1338"
  light:
    background: "#F7F8FA"
    on-background: "#0F1115"
    surface: "#FFFFFF"
    on-surface: "#0F1115"
    surface-container: "#F0F2F5"
    on-surface-variant: "#45474B"
    outline: "#8F9096"
    outline-variant: "#E2E2E8"
    primary: "#007A50"
    on-primary: "#FFFFFF"
    primary-container: "#BFFFD9"
    on-primary-container: "#002112"
    delete-container: "#FFEDEB"
    on-delete-container: "#92001B"
    unsure-container: "#FFEEDC"
    on-unsure-container: "#624000"
  dark:
    background: "#0F1115"
    on-background: "#F7F8FA"
    surface: "#181B20"
    on-surface: "#F7F8FA"
    surface-container: "#22262E"
    on-surface-variant: "#AAABB0"
    outline: "#5D5E63"
    outline-variant: "#2F3035"
    primary: "#2EE59D"
    on-primary: "#002112"
    primary-container: "#005234"
    on-primary-container: "#BFFFD9"
    delete-container: "#680010"
    on-delete-container: "#FFDAD8"
    unsure-container: "#442B00"
    on-unsure-container: "#FFDDB1"
```

## Typography

**Inter** handles all Latin UI copy, headlines, and tabular storage figures (`tabular-nums` for GB/MB counts, counters, and timers). **IBM Plex Sans Arabic** provides crisp, harmonious Arabic script support for multilingual onboarding and RTL settings.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 40px
    fontWeight: 800
    lineHeight: 46px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  arabic-md:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 22px
    letterSpacing: 0px
```

## Layout & Spacing

Designed for a `390x844` mobile viewport with comfortable 20px outer horizontal padding (`page-margin`) and 16px card gutters. Every interactive target (buttons, tab bar items, list rows, icon controls) enforces a minimum height and width of `48px` (`min-h-[48px] min-w-[48px]`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  page-margin: 20px
  section: 32px
```

## Elevation & Depth

Cards float cleanly above the `#F7F8FA` / `#0F1115` canvas using soft, diffused ambient shadows (`shadow-sm`, `shadow-md`, `shadow-lg`) in light mode and subtle `1px` tonal `outline-variant` borders in dark mode. Never pair heavy drop shadows with thick borders.

## Shapes

Cards and primary containers use a signature `24px` corner radius (`rounded-card` / `rounded-xl`). Action buttons, chips, and circular swipe controls use `rounded-full` (`9999px`) for a friendly, approachable feel.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Swipe cards respond immediately to thumb gestures with spring-like deceleration, while screen transitions and modal sheets settle smoothly.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  card-swipe:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0.8, 0.2, 1)
  surface-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone:** Encouraging, plain-spoken, privacy-reassuring, and upbeat—never preachy or technical.
- **Capitalisation:** Sentence case across all headings, cards, and buttons (e.g., "Swipe to clean", "Allow access", "Delete 214 items").
- **Numbers:** Always use `tabular-nums` for storage sizes (`3.4 GB`, `486 MB`), swipe counters (`23 / 412`), and streak counts.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Toggle** → `@components/toggle.html` — `toggle-standard`, `toggle-label`, `toggle-description`
