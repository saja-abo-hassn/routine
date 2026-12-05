import { LogOut } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { signOutApi } from '../../features/auth/authApi';
import { LanguageSwitcher } from '../LanguageSwitcher';
import { BrandLogo } from '../ui/BrandLogo';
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
      <DesktopSidebar />
      <div className="workspace-column">
        <header className="workspace-toolbar grid grid-cols-[1fr_auto_1fr] items-center gap-3 md:flex md:justify-end">
          <div className="md:hidden" aria-hidden="true" />
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-self-center no-underline md:hidden"
          >
            <BrandLogo size="sm" />
          </Link>

          <div className="flex items-center justify-self-end gap-2">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={() => void handleSignOut()}
              aria-label={t('controls.signOut')}
              className="inline-flex md:hidden items-center justify-center h-10 w-10 rounded-full border border-[var(--glass-border)] bg-white/85 text-[var(--text-secondary)] hover:text-[var(--color-accent)] cursor-pointer"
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
