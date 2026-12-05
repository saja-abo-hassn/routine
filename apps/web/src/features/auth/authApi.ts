import type {
  AuthSessionResponse,
  AuthUser,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  SignInRequest,
  SignUpRequest,
  UpdatePreferencesRequest,
} from '@routine/shared';
import { apiClient, refreshAccessTokenSingleFlight } from '../../lib/apiClient';
import { useAuthStore } from '../../stores/authStore';

export async function signUpApi(payload: SignUpRequest): Promise<AuthSessionResponse> {
  const { data } = await apiClient.post<AuthSessionResponse>('/api/v1/auth/signup', payload);
  useAuthStore.getState().setSession(data.user, data.accessToken);
  return data;
}

export async function signInApi(payload: SignInRequest): Promise<AuthSessionResponse> {
  const { data } = await apiClient.post<AuthSessionResponse>('/api/v1/auth/signin', payload);
  useAuthStore.getState().setSession(data.user, data.accessToken);
  return data;
}

export async function bootstrapSessionApi(): Promise<boolean> {
  try {
    await refreshAccessTokenSingleFlight();
    return true;
  } catch {
    useAuthStore.getState().clearSession();
    return false;
  }
}

export async function signOutApi(): Promise<void> {
  try {
    await apiClient.post('/api/v1/auth/signout');
  } finally {
    useAuthStore.getState().clearSession();
  }
}

export async function forgotPasswordApi(
  payload: ForgotPasswordRequest,
): Promise<{ message: string }> {
  const { data } = await apiClient.post<{ message: string }>(
    '/api/v1/auth/forgot-password',
    payload,
  );
  return data;
}

export async function resetPasswordApi(
  payload: ResetPasswordRequest,
): Promise<{ message: string }> {
  const { data } = await apiClient.post<{ message: string }>(
    '/api/v1/auth/reset-password',
    payload,
  );
  return data;
}

export async function updatePreferencesApi(
  payload: UpdatePreferencesRequest,
): Promise<{ user: AuthUser }> {
  const { data } = await apiClient.patch<{ user: AuthUser }>(
    '/api/v1/users/me/preferences',
    payload,
  );
  useAuthStore.getState().setUser(data.user);
  return data;
}
