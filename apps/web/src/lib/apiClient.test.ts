import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
import { useAuthStore } from '../stores/authStore';

const defaultAdapter = apiClient.defaults.adapter;

afterEach(() => {
  if (defaultAdapter !== undefined) {
    apiClient.defaults.adapter = defaultAdapter;
  } else {
    delete apiClient.defaults.adapter;
  }
  vi.restoreAllMocks();
  useAuthStore.getState().clearSession();
});

describe('apiClient single-flight refresh', () => {
  it('coalesces concurrent 401 refresh calls and retries with the refreshed bearer token', async () => {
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
      'expired-token',
    );

    const refreshSpy = vi.spyOn(axios, 'post').mockResolvedValue({
      data: {
        accessToken: 'fresh-token',
        user: useAuthStore.getState().user,
      },
    });

    const adapterSpy = vi
      .fn()
      .mockImplementation(async (config: InternalAxiosRequestConfig) => {
        if (config.headers.Authorization === 'Bearer expired-token') {
          throw {
            isAxiosError: true,
            config,
            response: {
              status: 401,
              data: { error: { code: 'INVALID_ACCESS_TOKEN' } },
              headers: new AxiosHeaders(),
              statusText: 'Unauthorized',
              config,
            },
          };
        }
        return {
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          config,
          data: { ok: true, authHeader: config.headers.Authorization },
        };
      });

    apiClient.defaults.adapter = adapterSpy;

    const [res1, res2] = await Promise.all([
      apiClient.get('/api/v1/users/me'),
      apiClient.get('/api/v1/dashboard/summary'),
    ]);

    expect(refreshSpy).toHaveBeenCalledTimes(1);
    expect(res1.data.authHeader).toBe('Bearer fresh-token');
    expect(res2.data.authHeader).toBe('Bearer fresh-token');
    expect(useAuthStore.getState().accessToken).toBe('fresh-token');
  });

  it('does not recurse when /api/v1/auth/refresh fails with 401', async () => {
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
      'expired-token',
    );

    const refreshSpy = vi.spyOn(axios, 'post').mockRejectedValue({
      isAxiosError: true,
      response: { status: 401, data: { error: { code: 'UNAUTHORIZED' } } },
    });

    apiClient.defaults.adapter = vi.fn().mockImplementation(async (config: InternalAxiosRequestConfig) => {
      throw {
        isAxiosError: true,
        config,
        response: {
          status: 401,
          data: { error: { code: 'UNAUTHORIZED' } },
          headers: new AxiosHeaders(),
          statusText: 'Unauthorized',
          config,
        },
      };
    });

    await expect(apiClient.get('/api/v1/users/me')).rejects.toBeDefined();
    expect(refreshSpy).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().status).toBe('unauthenticated');
    expect(useAuthStore.getState().accessToken).toBeNull();
  });

  it('skips the 401 interceptor when apiClient calls /api/v1/auth/refresh directly', async () => {
    const refreshSpy = vi.spyOn(axios, 'post');

    apiClient.defaults.adapter = vi.fn().mockImplementation(async (config: InternalAxiosRequestConfig) => {
      throw {
        isAxiosError: true,
        config,
        response: {
          status: 401,
          data: { error: { code: 'UNAUTHORIZED' } },
          headers: new AxiosHeaders(),
          statusText: 'Unauthorized',
          config,
        },
      };
    });

    await expect(apiClient.post('/api/v1/auth/refresh', {})).rejects.toBeDefined();
    expect(refreshSpy).not.toHaveBeenCalled();
  });
});
