import type { AuthUser } from '@routine/shared';
import { create } from 'zustand';

export type AuthStatus = 'hydrating' | 'authenticated' | 'unauthenticated';

interface AuthState {
  status: AuthStatus;
  accessToken: string | null;
  user: AuthUser | null;
  setSession: (user: AuthUser, accessToken: string) => void;
  setUser: (user: AuthUser) => void;
  setStatus: (status: AuthStatus) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'hydrating',
  accessToken: null,
  user: null,
  setSession: (user, accessToken) =>
    set({
      status: 'authenticated',
      user,
      accessToken,
    }),
  setUser: (user) => set({ user }),
  setStatus: (status) => set({ status }),
  clearSession: () =>
    set({
      status: 'unauthenticated',
      accessToken: null,
      user: null,
    }),
}));
