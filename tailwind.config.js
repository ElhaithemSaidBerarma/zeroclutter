// Theme values live in src/theme/themes.ts and arrive at runtime as CSS variables (ThemeProvider).
// These lists must match COLOR_TOKENS / FONT_TOKENS / RADIUS_TOKENS in src/theme/tokens.ts.
const colorTokens = [
  'background', 'on-background', 'surface', 'on-surface', 'surface-container', 'on-surface-variant',
  'outline', 'outline-variant', 'primary', 'on-primary', 'primary-container', 'on-primary-container',
  'keep', 'on-keep', 'delete', 'on-delete', 'delete-container', 'on-delete-container',
  'unsure', 'on-unsure', 'unsure-container', 'on-unsure-container', 'sky', 'on-sky', 'lavender', 'on-lavender',
];
const fontTokens = ['display', 'headline', 'title', 'body', 'label', 'mono', 'arabic'];
const radiusTokens = ['sm', 'DEFAULT', 'md', 'lg', 'xl'];

const fromEntries = (keys, fn) => Object.fromEntries(keys.map((k) => [k, fn(k)]));

/** @type {import('tailwindcss').Config} */
module.exports = {
  // The app switches themes with CSS variables, not dark: classes; only the browser preview needs this.
  darkMode: process.env.WEB_PREVIEW === '1' ? 'class' : 'media',
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: fromEntries(colorTokens, (t) => `rgb(var(--color-${t}) / <alpha-value>)`),
      fontFamily: fromEntries(fontTokens, (t) => `var(--font-${t})`),
      borderRadius: { ...fromEntries(radiusTokens, (t) => `var(--radius-${t})`), full: '9999px' },
      // Original's type scale. Weight comes from the font token (one font file per weight).
      fontSize: {
        'display-lg': ['40px', { lineHeight: '46px', letterSpacing: '-0.5px' }],
        'display-lg-mobile': ['32px', { lineHeight: '38px', letterSpacing: '-0.5px' }],
        'headline-lg': ['28px', { lineHeight: '34px', letterSpacing: '-0.3px' }],
        'headline-md': ['22px', { lineHeight: '28px', letterSpacing: '-0.2px' }],
        'title-lg': ['18px', { lineHeight: '24px', letterSpacing: '-0.1px' }],
        'title-md': ['16px', { lineHeight: '22px', letterSpacing: '0px' }],
        'body-lg': ['16px', { lineHeight: '24px', letterSpacing: '0px' }],
        'body-md': ['14px', { lineHeight: '20px', letterSpacing: '0px' }],
        'label-lg': ['14px', { lineHeight: '18px', letterSpacing: '0px' }],
        'label-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.2px' }],
        'arabic-md': ['15px', { lineHeight: '22px', letterSpacing: '0px' }],
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '12px',
        'gutter-lg': '16px',
        'gutter-xl': '24px',
        'page-margin': '20px',
        section: '32px',
      },
    },
  },
  plugins: [],
};
