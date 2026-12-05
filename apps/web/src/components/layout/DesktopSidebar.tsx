import {
  BookOpen,
  Briefcase,
  CalendarClock,
  HeartHandshake,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  MoonStar,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { signOutApi } from '../../features/auth/authApi';
import { useAuthStore } from '../../stores/authStore';
import { BrandLogo } from '../ui/BrandLogo';

export const WORKSPACE_NAV_ITEMS = [
  { key: 'dashboard', path: '/dashboard', Icon: LayoutDashboard },
  { key: 'routine', path: '/routine', Icon: CalendarClock },
  { key: 'health', path: '/health', Icon: HeartPulse },
  { key: 'work', path: '/work', Icon: Briefcase },
  { key: 'spiritual', path: '/spiritual', Icon: MoonStar },
  { key: 'selfCare', path: '/self-care', Icon: HeartHandshake },
  { key: 'culture', path: '/culture', Icon: BookOpen },
] as const;

export function DesktopSidebar() {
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
    <aside className="desktop-sidebar flex flex-col justify-between" aria-label={t('brand')}>
      <div>
        <Link className="sidebar-brand flex w-full justify-center" to="/dashboard">
          <BrandLogo size="lg" />
        </Link>

        <nav aria-label={t('navigation.mainLabel')} className="flex flex-col gap-1.5">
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

      <div className="mt-6 flex flex-col gap-3 border-t border-[var(--glass-border)] pt-4">
        {user ? (
          <div className="flex items-center gap-2.5 px-1 text-start">
            <span className="brand-gradient-bg inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white">
              {user.fullName.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                {user.fullName}
              </p>
              <p className="truncate text-[11px] text-[var(--text-muted)]">{user.email}</p>
            </div>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="inline-flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-sm font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--color-accent-soft)]/70 hover:text-[var(--color-accent)] cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
          <span>{t('controls.signOut')}</span>
        </button>
      </div>
    </aside>
  );
}
