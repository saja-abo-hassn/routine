import { LogOut } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { signOutApi } from '../../features/auth/authApi';
import { LanguageSwitcher } from '../LanguageSwitcher';
import { NotificationBell } from '../NotificationBell';
import { SeoHead } from '../SeoHead';
import { ThemeSwitcher } from '../ThemeSwitcher';
import { DesktopSidebar } from './DesktopSidebar';
import { LocalizedFooter } from './LocalizedFooter';
import { MobileBottomNavigation } from './MobileBottomNavigation';

export function WorkspaceLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation('common');
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleSignOut = async () => {
    await signOutApi();
    queryClient.clear();
    void navigate('/', { replace: true });
  };

  return (
    <div className="workspace-layout ambient-mesh">
      <SeoHead title={`${t('brand')} — ${t('workspace.title')}`} description={t('tagline')} noIndex />
      <DesktopSidebar />
      <div className="workspace-column">
        <header className="workspace-toolbar flex items-center justify-end gap-2">
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <NotificationBell />
            <ThemeSwitcher />
            <LanguageSwitcher />
            <button
              type="button"
              onClick={() => void handleSignOut()}
              aria-label={t('controls.signOut')}
              className="inline-flex md:hidden items-center justify-center h-11 w-11 rounded-full border border-[var(--glass-border)] bg-[var(--surface-pill)] text-[var(--text-secondary)] hover:text-[var(--color-accent)] cursor-pointer"
            >
              <LogOut className="h-4 w-4 rtl:rotate-180" />
            </button>
          </div>
        </header>

        <main className="workspace-content">{children}</main>
        <LocalizedFooter />
      </div>
      <MobileBottomNavigation />
    </div>
  );
}
