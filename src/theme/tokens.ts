// Token names shared by every theme. Names follow the primary (Original) Stitch HTML,
// minus its `light-` / `dark-` prefixes: `bg-light-surface dark:bg-dark-surface` → `bg-surface`.

export const COLOR_TOKENS = [
  'background',
  'on-background',
  'surface',
  'on-surface',
  'surface-container',
  'on-surface-variant',
  'outline',
  'outline-variant',
  'primary',
  'on-primary',
  'primary-container',
  'on-primary-container',
  'keep',
  'on-keep',
  'delete',
  'on-delete',
  'delete-container',
  'on-delete-container',
  'unsure',
  'on-unsure',
  'unsure-container',
  'on-unsure-container',
  'sky',
  'on-sky',
  'lavender',
  'on-lavender',
] as const;
export type ColorToken = (typeof COLOR_TOKENS)[number];

// One loaded font file per role, because Android can't pick a weight from a custom family.
export const FONT_TOKENS = ['display', 'headline', 'title', 'body', 'label', 'mono', 'arabic'] as const;
export type FontToken = (typeof FONT_TOKENS)[number];

export const RADIUS_TOKENS = ['sm', 'DEFAULT', 'md', 'lg', 'xl'] as const;
export type RadiusToken = (typeof RADIUS_TOKENS)[number];

export type Palette = Record<ColorToken, string>;

export type ThemeId = 'original' | 'electricMyth';
export type ColorMode = 'system' | 'light' | 'dark';

export type ThemeDefinition = {
  id: ThemeId;
  light: Palette;
  dark: Palette;
  fonts: Record<FontToken, string>;
  /** Used for every role when the app language is Arabic. */
  arabicFonts: Record<FontToken, string>;
  radii: Record<RadiusToken, number>;
};
