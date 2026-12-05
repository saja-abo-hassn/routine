import { cleanup, render, screen } from '@testing-library/react';
import axios, { AxiosError, AxiosHeaders } from 'axios';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '../stores/authStore';
import { useUiStore } from '../stores/uiStore';
import { App } from './App';

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
  useAuthStore.setState({
    status: 'hydrating',
    accessToken: null,
    user: null,
  });
  useUiStore.setState({ language: 'en' });
  window.history.replaceState({}, '', '/');
});

describe('App initial load (unauthenticated)', () => {
  it('settles to WelcomePage without recursion under StrictMode when /auth/refresh returns 401', async () => {
    const refreshError = new AxiosError(
      'Request failed with status code 401',
      'ERR_BAD_REQUEST',
      { headers: new AxiosHeaders(), url: '/api/v1/auth/refresh' },
      undefined,
      {
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        config: { headers: new AxiosHeaders(), url: '/api/v1/auth/refresh' },
        data: { error: { code: 'UNAUTHORIZED', message: 'No refresh token' } },
      },
    );

    const postSpy = vi.spyOn(axios, 'post').mockRejectedValue(refreshError);

    window.history.replaceState({}, '', '/');
    useAuthStore.setState({ status: 'hydrating', accessToken: null, user: null });

    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );

    expect(
      await screen.findByText(
        'Hello, this is a website helping you clarify your goals and achieve them.',
      ),
    ).toBeInTheDocument();
    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().status).toBe('unauthenticated');
  });

  it('settles to WelcomePage without recursion when /auth/refresh fails with network error', async () => {
    const networkError = new AxiosError('Network Error', 'ERR_NETWORK');
    const postSpy = vi.spyOn(axios, 'post').mockRejectedValue(networkError);

    window.history.replaceState({}, '', '/');
    useAuthStore.setState({ status: 'hydrating', accessToken: null, user: null });

    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );

    expect(
      await screen.findByText(
        'Hello, this is a website helping you clarify your goals and achieve them.',
      ),
    ).toBeInTheDocument();
    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().status).toBe('unauthenticated');
  });

  it('rejects malformed non-JSON /auth/refresh 200 responses and settles as unauthenticated', async () => {
    const postSpy = vi.spyOn(axios, 'post').mockResolvedValue({
      data: '<!doctype html><html></html>',
    });

    window.history.replaceState({}, '', '/');
    useAuthStore.setState({ status: 'hydrating', accessToken: null, user: null });

    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );

    expect(
      await screen.findByText(
        'Hello, this is a website helping you clarify your goals and achieve them.',
      ),
    ).toBeInTheDocument();
    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().status).toBe('unauthenticated');
    expect(useAuthStore.getState().user).toBeNull();
  });
});
