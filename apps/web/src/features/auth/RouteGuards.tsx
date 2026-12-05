import { Loader2 } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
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

  if (status === 'hydrating') {
    return <FullScreenHydrationLoader />;
  }

  if (status === 'authenticated') {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
