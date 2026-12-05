import { beforeEach, describe, expect, it } from 'vitest';
import { usePreferencesStore } from './preferences';

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  usePreferencesStore.setState({ language: 'en', theme: 'light' });
});

describe('persisted preferences', () => {
  it('persists language and theme across store rehydration', async () => {
    usePreferencesStore.getState().setLanguage('ar');
    usePreferencesStore.getState().setTheme('dark');
    const saved = localStorage.getItem('routine-preferences');
    usePreferencesStore.setState({ language: 'en', theme: 'light' });
    localStorage.setItem('routine-preferences', saved ?? '');
    await usePreferencesStore.persist.rehydrate();
    expect(usePreferencesStore.getState()).toMatchObject({ language: 'ar', theme: 'dark' });
  });

  it('falls back safely when stored preferences are invalid', async () => {
    localStorage.setItem(
      'routine-preferences',
      JSON.stringify({ state: { language: 'xx', theme: 'neon' }, version: 0 }),
    );
    await usePreferencesStore.persist.rehydrate();
    expect(usePreferencesStore.getState()).toMatchObject({ language: 'en', theme: 'light' });
  });

  it.each(['light', 'dark'] as const)('applies the %s theme', (theme) => {
    usePreferencesStore.getState().setTheme(theme);
    expect(document.documentElement).toHaveAttribute('data-theme', theme);
  });
});
