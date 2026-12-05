import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { PreferenceSchema, type Preference } from '@routine/shared';
import { setLanguage } from '../i18n/index';

type PreferencesState = Preference & {
  setLanguage: (language: Preference['language']) => void;
  setTheme: (theme: Preference['theme']) => void;
};

const defaults: Preference = { language: 'en', theme: 'light', version: 1 };

function applyTheme(theme: Preference['theme']) {
  if (typeof document !== 'undefined') document.documentElement.dataset.theme = theme;
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      ...defaults,
      setLanguage: (language) => {
        void setLanguage(language);
        set({ language });
      },
      setTheme: (theme) => {
        applyTheme(theme);
        set({ theme });
      },
    }),
    {
      name: 'routine-preferences',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ language, theme, version }) => ({ language, theme, version }),
      merge: (persisted, current) => {
        const parsed = PreferenceSchema.safeParse(persisted);
        const next = parsed.success ? parsed.data : defaults;
        applyTheme(next.theme);
        if (typeof document !== 'undefined') {
          document.documentElement.lang = next.language;
          document.documentElement.dir = next.language === 'ar' ? 'rtl' : 'ltr';
        }
        return { ...current, ...next };
      },
    },
  ),
);
