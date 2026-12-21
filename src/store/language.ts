import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Language } from '@/i18n/languages';

import { createKvStorage } from './kvStorage';

type LanguageState = {
  /** null = follow the phone's language. */
  language: Language | null;
  setLanguage: (language: Language) => void;
};

// Moves to the settings table in task 0.4.
export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      language: null,
      setLanguage: (language) => set({ language }),
    }),
    {
      name: 'language',
      storage: createKvStorage<Pick<LanguageState, 'language'>>(),
      partialize: ({ language }) => ({ language }),
    },
  ),
);
