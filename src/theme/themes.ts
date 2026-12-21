// The only file with raw color values. Sources:
// - Original: design/theme-1-original/.../swipeclean_design_system.md (primary theme, light + dark)
// - Electric Myth: design/theme-2-electric-myth/.../electric_myth_design_system.md (one scheme)
import type { FontFamily } from './fonts';
import type { FontToken, Palette, ThemeDefinition, ThemeId } from './tokens';

const originalAccents = {
  keep: '#2EE59D',
  'on-keep': '#002112',
  delete: '#FF5A5F',
  'on-delete': '#1A0002',
  unsure: '#FFB020',
  'on-unsure': '#291800',
  sky: '#7CC4FA',
  'on-sky': '#082032',
  lavender: '#C4B5FD',
  'on-lavender': '#1E1338',
};

const originalLight: Palette = {
  ...originalAccents,
  background: '#F7F8FA',
  'on-background': '#0F1115',
  surface: '#FFFFFF',
  'on-surface': '#0F1115',
  'surface-container': '#F0F2F5',
  'on-surface-variant': '#45474B',
  outline: '#8F9096',
  'outline-variant': '#E2E2E8',
  primary: '#007A50',
  'on-primary': '#FFFFFF',
  'primary-container': '#BFFFD9',
  'on-primary-container': '#002112',
  'delete-container': '#FFEDEB',
  'on-delete-container': '#92001B',
  'unsure-container': '#FFEEDC',
  'on-unsure-container': '#624000',
};

const originalDark: Palette = {
  ...originalAccents,
  background: '#0F1115',
  'on-background': '#F7F8FA',
  surface: '#181B20',
  'on-surface': '#F7F8FA',
  'surface-container': '#22262E',
  'on-surface-variant': '#AAABB0',
  outline: '#5D5E63',
  'outline-variant': '#2F3035',
  primary: '#2EE59D',
  'on-primary': '#002112',
  'primary-container': '#005234',
  'on-primary-container': '#BFFFD9',
  'delete-container': '#680010',
  'on-delete-container': '#FFDAD8',
  'unsure-container': '#442B00',
  'on-unsure-container': '#FFDDB1',
};

// Electric Myth mapped onto the same slots: paper surfaces, ink text and 1px ink rules,
// cobalt for primary/keep, vermilion only for delete, ink for unsure.
// The two *-container tints for delete are derived (the design system has none).
const electricMyth: Palette = {
  background: '#F3F2EE', // paper
  'on-background': '#0A0A33', // ink
  surface: '#F3F2EE',
  'on-surface': '#0A0A33',
  'surface-container': '#E8E6E0', // paper-dim
  'on-surface-variant': '#454557', // ink-muted
  outline: '#5E5D6A', // ink-subtle
  'outline-variant': '#0A0A33', // 1px ink rules
  primary: '#1F1FFF', // cobalt
  'on-primary': '#FFFFFF',
  'primary-container': '#E0E0FF', // cobalt-wash
  'on-primary-container': '#0500AB', // cobalt-deep
  keep: '#1F1FFF',
  'on-keep': '#FFFFFF',
  delete: '#FF4B1F', // vermilion
  'on-delete': '#FFFFFF',
  'delete-container': '#FFE4DC',
  'on-delete-container': '#8A1F00',
  unsure: '#0A0A33',
  'on-unsure': '#F3F2EE',
  'unsure-container': '#E8E6E0',
  'on-unsure-container': '#0A0A33',
  sky: '#C4C8FF', // cobalt-tint
  'on-sky': '#0500AB',
  lavender: '#E0E0FF',
  'on-lavender': '#0500AB',
};

// Electric Myth dark: not in the Stitch design, made by us in the same style (owner request,
// 2026-12-21). Ink canvas, paper text and 1px paper rules, a lighter cobalt so it reads on ink,
// vermilion still only for delete.
const electricMythDark: Palette = {
  background: '#0A0A33', // ink
  'on-background': '#F3F2EE', // paper
  surface: '#0A0A33',
  'on-surface': '#F3F2EE',
  'surface-container': '#16164A',
  'on-surface-variant': '#C4C8FF', // cobalt-tint
  outline: '#8B8BB0',
  'outline-variant': '#F3F2EE', // 1px paper rules
  primary: '#5B63FF', // cobalt-soft
  'on-primary': '#FFFFFF',
  'primary-container': '#0500AB', // cobalt-deep
  'on-primary-container': '#E0E0FF', // cobalt-wash
  keep: '#5B63FF',
  'on-keep': '#FFFFFF',
  delete: '#FF4B1F', // vermilion
  'on-delete': '#FFFFFF',
  'delete-container': '#4A1405',
  'on-delete-container': '#FFD2C4',
  unsure: '#F3F2EE',
  'on-unsure': '#0A0A33',
  'unsure-container': '#16164A',
  'on-unsure-container': '#F3F2EE',
  sky: '#373CFF', // cobalt-mid
  'on-sky': '#FFFFFF',
  lavender: '#0500AB',
  'on-lavender': '#E0E0FF',
};

const originalFonts: Record<FontToken, FontFamily> = {
  display: 'Inter_800ExtraBold',
  headline: 'Inter_700Bold',
  title: 'Inter_600SemiBold',
  body: 'Inter_400Regular',
  label: 'Inter_600SemiBold',
  mono: 'Inter_600SemiBold', // Original has no mono face; labels use Inter
  arabic: 'IBMPlexSansArabic_500Medium',
};

const electricMythFonts: Record<FontToken, FontFamily> = {
  display: 'BarlowCondensed_300Light',
  headline: 'BarlowCondensed_300Light',
  title: 'BarlowCondensed_400Regular',
  body: 'Inter_400Regular',
  label: 'JetBrainsMono_500Medium',
  mono: 'JetBrainsMono_500Medium',
  arabic: 'IBMPlexSansArabic_400Regular',
};

// Arabic: same roles, IBM Plex Sans Arabic at the closest weight.
const originalArabicFonts: Record<FontToken, FontFamily> = {
  display: 'IBMPlexSansArabic_700Bold',
  headline: 'IBMPlexSansArabic_700Bold',
  title: 'IBMPlexSansArabic_500Medium',
  body: 'IBMPlexSansArabic_400Regular',
  label: 'IBMPlexSansArabic_500Medium',
  mono: 'IBMPlexSansArabic_500Medium',
  arabic: 'IBMPlexSansArabic_500Medium',
};

const electricMythArabicFonts: Record<FontToken, FontFamily> = {
  display: 'IBMPlexSansArabic_300Light',
  headline: 'IBMPlexSansArabic_300Light',
  title: 'IBMPlexSansArabic_400Regular',
  body: 'IBMPlexSansArabic_400Regular',
  label: 'IBMPlexSansArabic_400Regular',
  mono: 'IBMPlexSansArabic_400Regular',
  arabic: 'IBMPlexSansArabic_400Regular',
};

export const THEMES: Record<ThemeId, ThemeDefinition> = {
  original: {
    id: 'original',
    light: originalLight,
    dark: originalDark,
    fonts: originalFonts,
    arabicFonts: originalArabicFonts,
    radii: { sm: 8, DEFAULT: 12, md: 16, lg: 20, xl: 24 },
  },
  electricMyth: {
    id: 'electricMyth',
    light: electricMyth,
    dark: electricMythDark,
    fonts: electricMythFonts,
    arabicFonts: electricMythArabicFonts,
    radii: { sm: 4, DEFAULT: 4, md: 6, lg: 6, xl: 6 },
  },
};

export const DEFAULT_THEME: ThemeId = 'original';
