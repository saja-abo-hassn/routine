import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { beforeEach, describe, expect, it } from 'vitest';
import { i18n } from '../i18n/index';
import { usePreferencesStore } from '../state/preferences';
import { ThemeSwitcher } from './ThemeSwitcher';

describe('ThemeSwitcher', () => {
  beforeEach(async () => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-theme-mode');
    usePreferencesStore.setState({ language: 'en', theme: 'light', resolvedTheme: 'light' });
    await i18n.changeLanguage('en');
  });

  it('switches between day, sunset, night, and auto modes and persists selection', async () => {
    const user = userEvent.setup();
    render(
      <I18nextProvider i18n={i18n}>
        <ThemeSwitcher />
      </I18nextProvider>,
    );

    const trigger = screen.getByRole('button', { name: 'Theme' });
    await user.click(trigger);

    await user.click(screen.getByRole('menuitemradio', { name: 'Sunset' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'sunset');
    expect(document.documentElement).toHaveAttribute('data-theme-mode', 'sunset');
    expect(usePreferencesStore.getState().theme).toBe('sunset');

    await user.click(trigger);
    await user.click(screen.getByRole('menuitemradio', { name: 'Night' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(document.documentElement).toHaveAttribute('data-theme-mode', 'dark');

    await user.click(trigger);
    await user.click(screen.getByRole('menuitemradio', { name: /Auto/i }));
    expect(document.documentElement).toHaveAttribute('data-theme-mode', 'auto');
    expect(JSON.parse(localStorage.getItem('routine-preferences') ?? '{}')?.state?.theme).toBe(
      'auto',
    );
  });
});
