import {
  BookOpen,
  Briefcase,
  CalendarClock,
  HeartHandshake,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  MoonStar,
  Settings,
  Users,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { signOutApi } from '../../features/auth/authApi';
import { useAuthStore } from '../../stores/authStore';
import { UserAvatar } from '../ui/UserAvatar';

export const WORKSPACE_NAV_ITEMS = [
  { key: 'dashboard', path: '/dashboard', Icon: LayoutDashboard },
  { key: 'routine', path: '/routine', Icon: CalendarClock },
  { key: 'health', path: '/health', Icon: HeartPulse },
  { key: 'work', path: '/work', Icon: Briefcase },
  { key: 'spiritual', path: '/spiritual', Icon: MoonStar },
  { key: 'selfCare', path: '/self-care', Icon: HeartHandshake },
  { key: 'culture', path: '/culture', Icon: BookOpen },
  { key: 'friends', path: '/friends', Icon: Users },
  { key: 'settings', path: '/settings', Icon: Settings },
] as const;

export function DesktopSidebar({ collapsed = false }: { collapsed?: boolean } = {}) {
  const { t } = useTranslation('common');
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleSignOut = async () => {
    await signOutApi();
    queryClient.clear();
    void navigate('/', { replace: true });
  };

  return (
    <aside
      className={`desktop-sidebar flex flex-col justify-between${collapsed ? ' is-collapsed' : ''}`}
      data-collapsed={collapsed ? 'true' : undefined}
      aria-label={t('brand')}
    >
      <div>
        <Link className="sidebar-brand" to="/dashboard" aria-label={t('brand')}>
          <img
            src="/logo-icon.svg"
            width={350}
            height={244}
            decoding="async"
            alt=""
            aria-hidden="true"
            className="sidebar-brand-icon"
            draggable={false}
          />
          {!collapsed ? <span className="sidebar-brand-text">{t('brand')}</span> : null}
        </Link>

        <nav aria-label={t('navigation.mainLabel')} className="flex flex-col gap-1">
          {WORKSPACE_NAV_ITEMS.map(({ key, path, Icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `routine-nav-link gap-3 text-sm font-medium ${isActive ? 'is-active' : ''}`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t(`navigation.${key}`)}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="mt-3 flex shrink-0 flex-col gap-2 border-t border-[var(--glass-border)] pt-3">
        {user ? (
          <Link
            to="/settings"
            className="flex min-h-11 items-center gap-2.5 rounded-xl px-1.5 py-1 text-start no-underline transition-colors hover:bg-[var(--surface-subtle)]"
          >
            <UserAvatar name={user.fullName} avatarUrl={user.avatarUrl} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                {user.fullName}
              </p>
              <p className="truncate text-[11px] text-[var(--text-muted)]">
                <span dir="ltr">{user.username ? `@${user.username}` : user.email}</span>
              </p>
            </div>
          </Link>
        ) : null}

        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="inline-flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-sm font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--color-accent-soft)]/70 hover:text-[var(--color-accent)] cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
          <span>{t('controls.signOut')}</span>
        </button>
      </div>
    </aside>
  );
}
