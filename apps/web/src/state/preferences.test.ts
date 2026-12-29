import { beforeEach, describe, expect, it } from 'vitest';
import { resolveThemeForDate, usePreferencesStore } from './preferences';

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('data-theme-mode');
  usePreferencesStore.setState({ language: 'en', theme: 'light', resolvedTheme: 'light' });
});

describe('persisted preferences', () => {
  it('persists language and theme across store rehydration', async () => {
    usePreferencesStore.getState().setLanguage('ar');
    usePreferencesStore.getState().setTheme('sunset');
    const saved = localStorage.getItem('routine-preferences');
    usePreferencesStore.setState({ language: 'en', theme: 'light', resolvedTheme: 'light' });
    localStorage.setItem('routine-preferences', saved ?? '');
    await usePreferencesStore.persist.rehydrate();
    expect(usePreferencesStore.getState()).toMatchObject({
      language: 'ar',
      theme: 'sunset',
      resolvedTheme: 'sunset',
    });
  });

  it('falls back safely when stored preferences are invalid', async () => {
    localStorage.setItem(
      'routine-preferences',
      JSON.stringify({ state: { language: 'xx', theme: 'neon' }, version: 0 }),
    );
    await usePreferencesStore.persist.rehydrate();
    expect(usePreferencesStore.getState()).toMatchObject({
      language: 'en',
      theme: 'light',
      resolvedTheme: 'light',
    });
  });

  it.each(['light', 'sunset', 'dark'] as const)('applies the %s theme', (theme) => {
    usePreferencesStore.getState().setTheme(theme);
    expect(document.documentElement).toHaveAttribute('data-theme', theme);
    expect(document.documentElement).toHaveAttribute('data-theme-mode', theme);
  });

  it('resolves auto theme according to local hour boundaries', () => {
    expect(resolveThemeForDate('auto', new Date(2026, 0, 1, 10, 0))).toBe('light');
    expect(resolveThemeForDate('auto', new Date(2026, 0, 1, 18, 0))).toBe('sunset');
    expect(resolveThemeForDate('auto', new Date(2026, 0, 1, 22, 0))).toBe('dark');
    expect(resolveThemeForDate('auto', new Date(2026, 0, 1, 3, 0))).toBe('dark');

    usePreferencesStore.getState().setTheme('auto');
    expect(document.documentElement).toHaveAttribute('data-theme-mode', 'auto');
    usePreferencesStore.getState().syncAutoTheme(new Date(2026, 0, 1, 18, 30));
    expect(document.documentElement).toHaveAttribute('data-theme', 'sunset');
    usePreferencesStore.getState().syncAutoTheme(new Date(2026, 0, 1, 23, 0));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });
});
