import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, AxiosHeaders } from 'axios';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { i18n, setLanguage } from '../../i18n/index';
import { useAuthStore } from '../../stores/authStore';
import * as authApi from './authApi';
import { ForgotPasswordPage } from './ForgotPasswordPage';
import { ResetPasswordPage } from './ResetPasswordPage';
import { GuestOnlyRoute, ProtectedRoute } from './RouteGuards';
import { SignInPage } from './SignInPage';
import { SignUpPage } from './SignUpPage';

function renderWithProviders(initialEntry: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route element={<GuestOnlyRoute />}>
              <Route path="/signup" element={<SignUpPage />} />
              <Route path="/signin" element={<SignInPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
            </Route>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<h1>Private Dashboard</h1>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  useAuthStore.getState().clearSession();
  await setLanguage('en');
});

describe('Auth Pages & Route Guards', () => {
  it('validates signup inputs inline and submits to signUpApi', async () => {
    const user = userEvent.setup();
    const signUpSpy = vi.spyOn(authApi, 'signUpApi').mockResolvedValue({
      accessToken: 'jwt-access',
      user: {
        id: 'u1',
        fullName: 'Saja Hasan',
        email: 'saja@routine.dev',
        preferredLanguage: 'en',
        timezone: 'UTC',
        dailyWaterTargetMl: 2500,
        createdAt: new Date().toISOString(),
        lastLoginAt: null,
      },
    });

    useAuthStore.getState().clearSession();
    renderWithProviders('/signup');

    // Submit empty form -> inline Zod validation messages render.
    await user.click(screen.getByRole('button', { name: 'Create Account' }));
    expect(await screen.findByText('Full name must be at least 2 characters')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Full Name'), 'Saja Hasan');
    await user.type(screen.getByLabelText('Email Address'), 'saja@routine.dev');
    await user.type(screen.getByLabelText('Password'), 'Password1');
    await user.type(screen.getByLabelText('Confirm Password'), 'Password1');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    await waitFor(() => {
      expect(signUpSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: 'Saja Hasan',
          email: 'saja@routine.dev',
          password: 'Password1',
        }),
      );
    });
  });

  it('displays localized API error messages on failed sign-in', async () => {
    const user = userEvent.setup();
    const axiosErr = new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 401,
      statusText: 'Unauthorized',
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
      data: { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' } },
    });
    vi.spyOn(authApi, 'signInApi').mockRejectedValue(axiosErr);

    useAuthStore.getState().clearSession();
    renderWithProviders('/signin');

    await user.type(screen.getByLabelText('Email Address'), 'user@routine.dev');
    await user.type(screen.getByLabelText('Password'), 'WrongPassword1');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(
      await screen.findByText('Invalid email or password. Please check and try again.'),
    ).toBeInTheDocument();
  });

  it('shows inbox confirmation after submitting forgot-password', async () => {
    const user = userEvent.setup();
    const forgotSpy = vi
      .spyOn(authApi, 'forgotPasswordApi')
      .mockResolvedValue({ message: 'Sent' });

    useAuthStore.getState().clearSession();
    renderWithProviders('/forgot-password');

    await user.type(screen.getByLabelText('Email Address'), 'saja@routine.dev');
    await user.click(screen.getByRole('button', { name: 'Send Reset Link' }));

    expect(await screen.findByText('Check your inbox')).toBeInTheDocument();
    expect(forgotSpy).toHaveBeenCalledWith({ email: 'saja@routine.dev' });
  });

  it('handles missing token and successful password reset on ResetPasswordPage', async () => {
    const user = userEvent.setup();
    useAuthStore.getState().clearSession();

    renderWithProviders('/reset-password');
    expect(screen.getByText('Reset link is incomplete')).toBeInTheDocument();
    cleanup();

    const resetSpy = vi
      .spyOn(authApi, 'resetPasswordApi')
      .mockResolvedValue({ message: 'Updated' });

    renderWithProviders('/reset-password?token=valid_reset_token_1234567890');
    await user.type(screen.getByLabelText('Password'), 'NewPassword1');
    await user.type(screen.getByLabelText('Confirm Password'), 'NewPassword1');
    await user.click(screen.getByRole('button', { name: 'Update Password' }));

    expect(await screen.findByText('Password updated')).toBeInTheDocument();
    expect(resetSpy).toHaveBeenCalledWith({
      token: 'valid_reset_token_1234567890',
      password: 'NewPassword1',
    });
  });

  it('protects private routes from guests and redirects signed-in users away from auth routes', async () => {
    useAuthStore.getState().clearSession();
    const enView = renderWithProviders('/dashboard');
    expect(screen.getByText('Sign in to Routine')).toBeInTheDocument();
    expect(enView.container.querySelectorAll('.brand-logo-shell img')).toHaveLength(1);
    expect(enView.container.querySelector('.brand-logo-shell img')).toHaveAttribute(
      'src',
      '/logo-icon.svg',
    );
    expect(enView.container.querySelector('header img')).toBeNull();
    expect(screen.getByText('Routine')).toBeInTheDocument();
    expect(screen.queryByText('روتين')).not.toBeInTheDocument();
    cleanup();

    await setLanguage('ar');
    const arView = renderWithProviders('/signin');
    expect(arView.container.querySelectorAll('.brand-logo-shell img')).toHaveLength(1);
    expect(arView.container.querySelector('.brand-logo-shell img')).toHaveAttribute(
      'src',
      '/logo-icon.svg',
    );
    expect(arView.container.querySelector('header img')).toBeNull();
    expect(screen.getByText('روتين')).toBeInTheDocument();
    expect(screen.queryByText('Routine')).not.toBeInTheDocument();
    cleanup();
    await setLanguage('en');

    useAuthStore.getState().setSession(
      {
        id: 'u1',
        fullName: 'Saja',
        email: 'saja@routine.dev',
        preferredLanguage: 'en',
        timezone: 'UTC',
        dailyWaterTargetMl: 2500,
        createdAt: new Date().toISOString(),
        lastLoginAt: null,
      },
      'jwt-token',
    );
    renderWithProviders('/signin');
    expect(screen.getByText('Private Dashboard')).toBeInTheDocument();
  });
});
