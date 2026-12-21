import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_THEME } from '@/theme/themes';
import type { ColorMode, ThemeId } from '@/theme/tokens';

type ThemeState = {
  themeId: ThemeId;
  colorMode: ColorMode;
  setTheme: (themeId: ThemeId) => void;
  setColorMode: (colorMode: ColorMode) => void;
};

// Saved in expo-sqlite's key-value store (sync reads, so the right theme shows on the first frame).
// Moves to the settings table in task 0.4.
const syncStorage = createJSONStorage<Pick<ThemeState, 'themeId' | 'colorMode'>>(() => ({
  getItem: (key) => Storage.getItemSync(key),
  setItem: (key, value) => Storage.setItemSync(key, value),
  removeItem: (key) => {
    Storage.removeItemSync(key);
  },
}));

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
      storage: syncStorage,
      partialize: ({ themeId, colorMode }) => ({ themeId, colorMode }),
    },
  ),
);
