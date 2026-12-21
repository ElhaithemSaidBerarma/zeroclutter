import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { DEFAULT_THEME } from '@/theme/themes';
import type { ColorMode, ThemeId } from '@/theme/tokens';

import { createKvStorage } from './kvStorage';

type ThemeState = {
  themeId: ThemeId;
  colorMode: ColorMode;
  setTheme: (themeId: ThemeId) => void;
  setColorMode: (colorMode: ColorMode) => void;
};

// Moves to the settings table in task 0.4.
export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      themeId: DEFAULT_THEME,
      colorMode: 'system',
      setTheme: (themeId) => set({ themeId }),
      setColorMode: (colorMode) => set({ colorMode }),
    }),
    {
      name: 'theme',
      storage: createKvStorage<Pick<ThemeState, 'themeId' | 'colorMode'>>(),
      partialize: ({ themeId, colorMode }) => ({ themeId, colorMode }),
    },
  ),
);
