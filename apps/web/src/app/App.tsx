import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { I18nextProvider } from 'react-i18next';
import { RouterProvider } from 'react-router-dom';
import { bootstrapSessionApi } from '../features/auth/authApi';
import { i18n } from '../i18n/index';
import { usePreferencesStore } from '../state/preferences';
import { router } from './router';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60_000,
      gcTime: 10 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  const theme = usePreferencesStore((state) => state.theme);
  const syncAutoTheme = usePreferencesStore((state) => state.syncAutoTheme);

  useEffect(() => {
    void bootstrapSessionApi();
  }, []);

  useEffect(() => {
    if (theme !== 'auto') return;
    syncAutoTheme();
    const interval = window.setInterval(() => syncAutoTheme(), 60_000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncAutoTheme();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [theme, syncAutoTheme]);

  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <RouterProvider router={router} />
      </I18nextProvider>
    </QueryClientProvider>
  );
}
