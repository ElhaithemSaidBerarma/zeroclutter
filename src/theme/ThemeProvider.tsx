import { vars } from 'nativewind';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme, View } from 'react-native';

import { useLanguage } from '@/i18n';
import { useThemeStore } from '@/store/theme';

import { THEMES } from './themes';
import { COLOR_TOKENS, FONT_TOKENS, RADIUS_TOKENS, type Palette, type ThemeDefinition } from './tokens';

type ResolvedTheme = {
  definition: ThemeDefinition;
  scheme: 'light' | 'dark';
  /** Raw colors, for the few props that can't take a class (StatusBar, icons, Skia). */
  colors: Palette;
};

const ThemeContext = createContext<ResolvedTheme | null>(null);

/** "#2EE59D" → "46 229 157", the format Tailwind's `<alpha-value>` needs. */
function hexToRgbChannels(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

function buildVars(definition: ThemeDefinition, colors: Palette, arabic: boolean) {
  const fonts = arabic ? definition.arabicFonts : definition.fonts;
  const values: Record<string, string | number> = {};
  for (const token of COLOR_TOKENS) values[`--color-${token}`] = hexToRgbChannels(colors[token]);
  for (const token of FONT_TOKENS) values[`--font-${token}`] = fonts[token];
  for (const token of RADIUS_TOKENS) values[`--radius-${token}`] = definition.radii[token];
  return vars(values);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const themeId = useThemeStore((s) => s.themeId);
  const colorMode = useThemeStore((s) => s.colorMode);
  const systemScheme = useColorScheme();
  const arabic = useLanguage() === 'ar';

  const scheme: 'light' | 'dark' =
    colorMode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : colorMode;
  const definition = THEMES[themeId];
  const colors = definition[scheme];

  const style = useMemo(() => buildVars(definition, colors, arabic), [definition, colors, arabic]);
  const value = useMemo(() => ({ definition, scheme, colors }), [definition, scheme, colors]);

  return (
    <ThemeContext.Provider value={value}>
      <View style={[{ flex: 1 }, style]}>{children}</View>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ResolvedTheme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside ThemeProvider');
  return theme;
}
