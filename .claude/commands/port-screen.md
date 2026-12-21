---
description: Port one Stitch HTML screen to React Native (usage: /port-screen home)
argument-hint: <screen file name without .html>
---
Port design/theme-2-electric-myth/$ARGUMENTS.html into the matching screen in app/. Follow the "Porting the Stitch designs" rules in CLAUDE.md: same layout, spacing and text as the HTML, same Tailwind classes where NativeWind supports them, theme tokens instead of hard-coded colors and fonts, all text through i18n (en, fr, ar). If design/theme-2-electric-myth/$ARGUMENTS.png exists, compare with it. Then list every difference from the HTML and why.
