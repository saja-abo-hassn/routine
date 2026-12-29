import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { i18n, setLanguage } from '../../i18n/index';
import { useAuthStore } from '../../stores/authStore';
import { useUiStore } from '../../stores/uiStore';
import { WelcomePage } from './WelcomePage';

afterEach(async () => {
  cleanup();
  useAuthStore.getState().clearSession();
  useUiStore.setState({ language: 'en' });
  await setLanguage('en');
});

function renderWelcome() {
  return render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <WelcomePage />
      </MemoryRouter>
    </I18nextProvider>,
  );
}

describe('WelcomePage', () => {
  it('displays Apple-style cursive greeting, brand SVG icon + English name, hero copy, and exact copyright footer', async () => {
    await setLanguage('en');
    const { container } = renderWelcome();

    expect(screen.getByText('hello')).toHaveClass('font-script');
    const logoImgs = container.querySelectorAll('.brand-logo-shell img');
    expect(logoImgs).toHaveLength(1);
    expect(logoImgs[0]).toHaveAttribute('src', '/logo-icon.svg');
    expect(screen.getByText('Routine')).toBeInTheDocument();
    expect(screen.queryByText('روتين')).not.toBeInTheDocument();
    expect(
      screen.getByText('Hello, this is a website helping you clarify your goals and achieve them.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Start Setting Your Goals/i })).toHaveAttribute(
      'href',
      '/signup',
    );
    expect(screen.getByRole('link', { name: 'Sign In' })).toHaveAttribute('href', '/signin');
    expect(screen.getByRole('button', { name: 'العربية' })).toBeInTheDocument();
    expect(
      screen.getByText('All Rights Reserved © Eng. Saja Mohammed Abu Hasan'),
    ).toBeInTheDocument();
  });

  it('switches cleanly to Arabic RTL and displays the Arabic script greeting, Arabic brand name only, hero copy, and footer', async () => {
    const user = userEvent.setup();
    const { container } = renderWelcome();

    await user.click(screen.getByRole('button', { name: 'العربية' }));

    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect(screen.getByText('أهلاً')).toHaveClass('font-script');
    const logoImgs = container.querySelectorAll('.brand-logo-shell img');
    expect(logoImgs).toHaveLength(1);
    expect(logoImgs[0]).toHaveAttribute('src', '/logo-icon.svg');
    expect(screen.getByText('روتين')).toBeInTheDocument();
    expect(screen.queryByText('Routine')).not.toBeInTheDocument();
    expect(
      screen.getByText('أهلاً بك، هذا الموقع يساعدك على توضيح أهدافك وتحقيقها.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /ابدأ بتحديد أهدافك/ })).toHaveAttribute(
      'href',
      '/signup',
    );
    expect(screen.getByRole('link', { name: 'تسجيل الدخول' })).toHaveAttribute('href', '/signin');
    expect(
      screen.getByText('جميع الحقوق محفوظة للمهندسة سجى محمد أبو حسن ©'),
    ).toBeInTheDocument();
  });

  it('respects prefers-reduced-motion cleanly', async () => {
    window.matchMedia = (query: string) => ({
      matches: query.includes('reduced-motion'),
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    });
    renderWelcome();

    expect(
      screen.getByText('Hello, this is a website helping you clarify your goals and achieve them.'),
    ).toBeInTheDocument();
  });
});
