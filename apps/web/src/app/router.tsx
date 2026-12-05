import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { GuestOnlyRoute, ProtectedRoute } from '../features/auth/RouteGuards';

const WelcomePage = lazy(() =>
  import('../features/welcome/WelcomePage').then((module) => ({ default: module.WelcomePage })),
);
const SignUpPage = lazy(() =>
  import('../features/auth/SignUpPage').then((module) => ({ default: module.SignUpPage })),
);
const SignInPage = lazy(() =>
  import('../features/auth/SignInPage').then((module) => ({ default: module.SignInPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('../features/auth/ForgotPasswordPage').then((module) => ({
    default: module.ForgotPasswordPage,
  })),
);
const ResetPasswordPage = lazy(() =>
  import('../features/auth/ResetPasswordPage').then((module) => ({
    default: module.ResetPasswordPage,
  })),
);
const WorkspaceLayout = lazy(() =>
  import('../components/layout/WorkspaceLayout').then((module) => ({
    default: module.WorkspaceLayout,
  })),
);
const DashboardPage = lazy(() =>
  import('../features/dashboard/DashboardPage').then((module) => ({
    default: module.DashboardPage,
  })),
);
const RoutinePage = lazy(() =>
  import('../features/routine/RoutinePage').then((module) => ({
    default: module.RoutinePage,
  })),
);
const HealthPage = lazy(() =>
  import('../features/pillars/health/HealthPage').then((module) => ({
    default: module.HealthPage,
  })),
);
const WorkPage = lazy(() =>
  import('../features/pillars/work/WorkPage').then((module) => ({
    default: module.WorkPage,
  })),
);
const SpiritualPage = lazy(() =>
  import('../features/pillars/spiritual/SpiritualPage').then((module) => ({
    default: module.SpiritualPage,
  })),
);
const SelfCarePage = lazy(() =>
  import('../features/pillars/self-care/SelfCarePage').then((module) => ({
    default: module.SelfCarePage,
  })),
);
const CulturePage = lazy(() =>
  import('../features/pillars/culture/CulturePage').then((module) => ({
    default: module.CulturePage,
  })),
);

function LazyPage({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<main className="route-loading" aria-busy="true" />}>
      <>{children}</>
    </Suspense>
  );
}

function WorkspaceRoute() {
  return (
    <LazyPage>
      <WorkspaceLayout>
        <Outlet />
      </WorkspaceLayout>
    </LazyPage>
  );
}

export const router = createBrowserRouter([
  {
    element: <GuestOnlyRoute />,
    children: [
      {
        path: '/',
        element: (
          <LazyPage>
            <WelcomePage />
          </LazyPage>
        ),
      },
      {
        path: '/signup',
        element: (
          <LazyPage>
            <SignUpPage />
          </LazyPage>
        ),
      },
      {
        path: '/register',
        element: <Navigate to="/signup" replace />,
      },
      {
        path: '/signin',
        element: (
          <LazyPage>
            <SignInPage />
          </LazyPage>
        ),
      },
      {
        path: '/login',
        element: <Navigate to="/signin" replace />,
      },
      {
        path: '/forgot-password',
        element: (
          <LazyPage>
            <ForgotPasswordPage />
          </LazyPage>
        ),
      },
      {
        path: '/reset-password',
        element: (
          <LazyPage>
            <ResetPasswordPage />
          </LazyPage>
        ),
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <WorkspaceRoute />,
        children: [
          {
            path: '/dashboard',
            element: (
              <LazyPage>
                <DashboardPage />
              </LazyPage>
            ),
          },
          {
            path: '/routine',
            element: (
              <LazyPage>
                <RoutinePage />
              </LazyPage>
            ),
          },
          {
            path: '/health',
            element: (
              <LazyPage>
                <HealthPage />
              </LazyPage>
            ),
          },
          {
            path: '/work',
            element: (
              <LazyPage>
                <WorkPage />
              </LazyPage>
            ),
          },
          {
            path: '/spiritual',
            element: (
              <LazyPage>
                <SpiritualPage />
              </LazyPage>
            ),
          },
          {
            path: '/faith',
            element: <Navigate to="/spiritual" replace />,
          },
          {
            path: '/self-care',
            element: (
              <LazyPage>
                <SelfCarePage />
              </LazyPage>
            ),
          },
          {
            path: '/culture',
            element: (
              <LazyPage>
                <CulturePage />
              </LazyPage>
            ),
          },
        ],
      },
    ],
  },
]);
