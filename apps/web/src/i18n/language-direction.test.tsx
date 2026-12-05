import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { i18n, setLanguage } from './index';

function Probe() {
  const { t } = useTranslation('common');
  return <p>{t('welcome.title')}</p>;
}

afterEach(() => {
  cleanup();
  document.documentElement.lang = 'en';
  document.documentElement.dir = 'ltr';
});

describe('language direction', () => {
  it('updates translated content and document language/direction for Arabic', async () => {
    render(
      <I18nextProvider i18n={i18n}>
        <Probe />
      </I18nextProvider>,
    );
    await setLanguage('ar');
    expect(screen.getByText('أهلًا بك في روتين')).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
  });

  it('updates translated content and document language/direction for English', async () => {
    render(
      <I18nextProvider i18n={i18n}>
        <Probe />
      </I18nextProvider>,
    );
    await setLanguage('en');
    expect(screen.getByText('Welcome to Routine')).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');
  });
});
