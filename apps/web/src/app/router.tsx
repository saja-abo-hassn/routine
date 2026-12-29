import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { GuestOnlyRoute, ProtectedRoute } from '../features/auth/RouteGuards';
import { ensureI18nNamespaces, type LazyI18nNamespace } from '../i18n/index';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function lazyWithI18n<T extends ComponentType<any>>(
  loader: () => Promise<{ default: T }>,
  namespaces: readonly LazyI18nNamespace[] = [],
) {
  return lazy(async () => {
    const [mod] = await Promise.all([
      loader(),
      namespaces.length > 0 ? ensureI18nNamespaces(namespaces) : Promise.resolve(),
    ]);
    return mod;
  });
}

const WelcomePage = lazyWithI18n(() =>
  import('../features/welcome/WelcomePage').then((module) => ({ default: module.WelcomePage })),
);
const SignUpPage = lazyWithI18n(
  () => import('../features/auth/SignUpPage').then((module) => ({ default: module.SignUpPage })),
  ['auth'],
);
const SignInPage = lazyWithI18n(
  () => import('../features/auth/SignInPage').then((module) => ({ default: module.SignInPage })),
  ['auth'],
);
const ForgotPasswordPage = lazyWithI18n(
  () =>
    import('../features/auth/ForgotPasswordPage').then((module) => ({
      default: module.ForgotPasswordPage,
    })),
  ['auth'],
);
const ResetPasswordPage = lazyWithI18n(
  () =>
    import('../features/auth/ResetPasswordPage').then((module) => ({
      default: module.ResetPasswordPage,
    })),
  ['auth'],
);
const WorkspaceLayout = lazyWithI18n(
  () =>
    import('../components/layout/WorkspaceLayout').then((module) => ({
      default: module.WorkspaceLayout,
    })),
  ['social'],
);
const DashboardPage = lazyWithI18n(
  () =>
    import('../features/dashboard/DashboardPage').then((module) => ({
      default: module.DashboardPage,
    })),
  ['dashboard', 'routine'],
);
const RoutinePage = lazyWithI18n(
  () =>
    import('../features/routine/RoutinePage').then((module) => ({
      default: module.RoutinePage,
    })),
  ['routine'],
);
const HealthPage = lazyWithI18n(
  () =>
    import('../features/pillars/health/HealthPage').then((module) => ({
      default: module.HealthPage,
    })),
  ['pillars'],
);
const WorkPage = lazyWithI18n(
  () =>
    import('../features/pillars/work/WorkPage').then((module) => ({
      default: module.WorkPage,
    })),
  ['pillars'],
);
const SpiritualPage = lazyWithI18n(
  () =>
    import('../features/pillars/spiritual/SpiritualPage').then((module) => ({
      default: module.SpiritualPage,
    })),
  ['pillars'],
);
const SelfCarePage = lazyWithI18n(
  () =>
    import('../features/pillars/self-care/SelfCarePage').then((module) => ({
      default: module.SelfCarePage,
    })),
  ['pillars'],
);
const CulturePage = lazyWithI18n(
  () =>
    import('../features/pillars/culture/CulturePage').then((module) => ({
      default: module.CulturePage,
    })),
  ['pillars'],
);
const SettingsPage = lazyWithI18n(
  () =>
    import('../features/settings/SettingsPage').then((module) => ({
      default: module.SettingsPage,
    })),
  ['social', 'pillars'],
);
const FriendsPage = lazyWithI18n(
  () =>
    import('../features/social/FriendsPage').then((module) => ({
      default: module.FriendsPage,
    })),
  ['social', 'pillars'],
);
const FriendProfilePage = lazyWithI18n(
  () =>
    import('../features/social/FriendProfilePage').then((module) => ({
      default: module.FriendProfilePage,
    })),
  ['social'],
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
        path: '/ar',
        element: (
          <LazyPage>
            <WelcomePage forcedLanguage="ar" />
          </LazyPage>
        ),
      },
      {
        path: '/en',
        element: (
          <LazyPage>
            <WelcomePage forcedLanguage="en" />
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
          {
            path: '/friends',
            element: (
              <LazyPage>
                <FriendsPage />
              </LazyPage>
            ),
          },
          {
            path: '/friends/:friendId',
            element: (
              <LazyPage>
                <FriendProfilePage />
              </LazyPage>
            ),
          },
          {
            path: '/settings',
            element: (
              <LazyPage>
                <SettingsPage />
              </LazyPage>
            ),
          },
        ],
      },
    ],
  },
]);
