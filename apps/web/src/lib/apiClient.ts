import type { AuthSessionResponse } from '@routine/shared';
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../stores/authStore';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const SKIP_REFRESH_PATHS = [
  '/api/v1/auth/signin',
  '/api/v1/auth/signup',
  '/api/v1/auth/refresh',
  '/api/v1/auth/signout',
  '/api/v1/auth/forgot-password',
  '/api/v1/auth/reset-password',
];

export const CSRF_HEADER_VALUE = 'RoutineWeb';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': CSRF_HEADER_VALUE,
  },
});

let activeRefreshPromise: Promise<string> | null = null;
const retriedConfigs = new WeakSet<object>();

export async function refreshAccessTokenSingleFlight(): Promise<string> {
  if (!activeRefreshPromise) {
    activeRefreshPromise = axios
      .post<AuthSessionResponse>(
        `${API_BASE_URL}/api/v1/auth/refresh`,
        {},
        {
          withCredentials: true,
          headers: {
            'X-Requested-With': CSRF_HEADER_VALUE,
          },
        },
      )
      .then((response) => {
        const payload = response.data as Partial<AuthSessionResponse> | undefined;
        if (!payload?.accessToken || !payload.user?.id) {
          throw new Error('Invalid refresh session payload');
        }
        activeRefreshPromise = null;
        useAuthStore.getState().setSession(payload.user, payload.accessToken);
        return payload.accessToken;
      })
      .catch((error: unknown) => {
        activeRefreshPromise = null;
        useAuthStore.getState().clearSession();
        throw error;
      })
      .finally(() => {
        activeRefreshPromise = null;
      });
  }

  return activeRefreshPromise;
}

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;
    const requestUrl = String(originalRequest?.url ?? '').split('?')[0] ?? '';

    const shouldSkip = SKIP_REFRESH_PATHS.some((path) => requestUrl.includes(path));
    const alreadyRetried =
      Boolean(originalRequest?._retry) ||
      (originalRequest ? retriedConfigs.has(originalRequest) : false);

    if (status === 401 && originalRequest && !alreadyRetried && !shouldSkip) {
      originalRequest._retry = true;
      retriedConfigs.add(originalRequest);
      try {
        const newAccessToken = await refreshAccessTokenSingleFlight();
        if (typeof originalRequest.headers?.set === 'function') {
          originalRequest.headers.set('Authorization', `Bearer ${newAccessToken}`);
        } else {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }
        return apiClient(originalRequest);
      } catch (refreshError) {
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

interface ApiErrorShape {
  error?: {
    code?: string;
    message?: string;
  };
}

export function getApiErrorCode(error: unknown): string | null {
  if (axios.isAxiosError<ApiErrorShape>(error)) {
    if (!error.response) return 'NETWORK_ERROR';
    return error.response.data?.error?.code ?? null;
  }
  return null;
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorShape>(error)) {
    return error.response?.data?.error?.message ?? fallback;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}
