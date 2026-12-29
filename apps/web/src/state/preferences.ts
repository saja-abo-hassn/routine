import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  Preference,
  ResolvedTheme,
  ThemePreference,
} from '@routine/shared';
import { setLanguage } from '../i18n/index';

function parseStoredPreference(value: unknown): Preference | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as Record<string, unknown>;
  const language = candidate.language;
  const theme = candidate.theme;
  if (language !== 'ar' && language !== 'en') return null;
  if (theme !== 'light' && theme !== 'sunset' && theme !== 'dark' && theme !== 'auto') {
    return null;
  }
  return {
    language,
    theme,
    version: 1,
  };
}

export const THEME_META_COLORS: Record<ResolvedTheme, string> = {
  light: '#F8F7FC',
  sunset: '#FDF1E8',
  dark: '#0B1326',
};

export function resolveThemeForDate(mode: ThemePreference, date: Date = new Date()): ResolvedTheme {
  if (mode === 'auto') {
    const hour = date.getHours();
    if (hour >= 6 && hour < 17) return 'light';
    if (hour >= 17 && hour < 20) return 'sunset';
    return 'dark';
  }
  return mode;
}

export function applyThemeToDocument(
  mode: ThemePreference,
  date: Date = new Date(),
): ResolvedTheme {
  const resolved = resolveThemeForDate(mode, date);
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.themeMode = mode;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', THEME_META_COLORS[resolved]);
    }
  }
  return resolved;
}

type PreferencesState = Preference & {
  resolvedTheme: ResolvedTheme;
  setLanguage: (language: Preference['language']) => void;
  setTheme: (theme: ThemePreference) => void;
  syncAutoTheme: (date?: Date) => void;
};

const defaults: Preference = { language: 'en', theme: 'light', version: 1 };

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set, get) => ({
      ...defaults,
      resolvedTheme: resolveThemeForDate(defaults.theme),
      setLanguage: (language) => {
        void setLanguage(language);
        set({ language });
      },
      setTheme: (theme) => {
        const resolvedTheme = applyThemeToDocument(theme);
        set({ theme, resolvedTheme });
      },
      syncAutoTheme: (date = new Date()) => {
        if (get().theme !== 'auto') return;
        const resolvedTheme = applyThemeToDocument('auto', date);
        if (resolvedTheme !== get().resolvedTheme) {
          set({ resolvedTheme });
        }
      },
    }),
    {
      name: 'routine-preferences',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ language, theme, version }) => ({ language, theme, version }),
      merge: (persisted, current) => {
        const next = parseStoredPreference(persisted) ?? defaults;
        const resolvedTheme = applyThemeToDocument(next.theme);
        if (typeof document !== 'undefined') {
          document.documentElement.lang = next.language;
          document.documentElement.dir = next.language === 'ar' ? 'rtl' : 'ltr';
        }
        return { ...current, ...next, resolvedTheme };
      },
    },
  ),
);
