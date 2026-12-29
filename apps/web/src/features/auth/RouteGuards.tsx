import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ensureI18nNamespaces } from '../../i18n/index';
import { useAuthStore } from '../../stores/authStore';

function FullScreenHydrationLoader() {
  return (
    <main
      className="flex min-h-[100svh] items-center justify-center ambient-mesh"
      aria-busy="true"
    >
      <Loader2
        className="h-8 w-8 animate-spin text-[var(--color-primary)]"
        aria-label="Loading"
      />
    </main>
  );
}

export function ProtectedRoute() {
  const status = useAuthStore((state) => state.status);
  const location = useLocation();

  useEffect(() => {
    if (status !== 'hydrating') return;
    // Preload workspace shell, dashboard, and required i18n namespaces in parallel with /auth/refresh
    void import('../../components/layout/WorkspaceLayout');
    void import('../dashboard/DashboardPage');
    void ensureI18nNamespaces(['dashboard', 'routine', 'social']);
  }, [status]);

  if (status === 'hydrating') {
    return <FullScreenHydrationLoader />;
  }

  if (status !== 'authenticated') {
    return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}

export function GuestOnlyRoute() {
  const status = useAuthStore((state) => state.status);

  if (status === 'authenticated') {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
