import type { Language } from '@routine/shared';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { setLanguage } from '../i18n/index';

interface UiState {
  language: Language;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      language: 'en',
      setLanguage: (language) => {
        void setLanguage(language);
        set({ language });
      },
      toggleLanguage: () => {
        const next: Language = get().language === 'en' ? 'ar' : 'en';
        void setLanguage(next);
        set({ language: next });
      },
    }),
    {
      name: 'routine-ui',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ language }) => ({ language }),
      merge: (persisted, current) => {
        const stored = persisted as Partial<UiState> | undefined;
        const language: Language = stored?.language === 'ar' ? 'ar' : 'en';
        if (typeof document !== 'undefined') {
          document.documentElement.lang = language;
          document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
        }
        return { ...current, language };
      },
    },
  ),
);
