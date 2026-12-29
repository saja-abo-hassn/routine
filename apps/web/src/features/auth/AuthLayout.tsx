import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { SeoHead } from '../../components/SeoHead';
import { ThemeSwitcher } from '../../components/ThemeSwitcher';
import { LocalizedFooter } from '../../components/layout/LocalizedFooter';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { GlassCard } from '../../components/ui/GlassCard';

interface AuthLayoutProps {
  badge: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ badge, title, subtitle, children }: AuthLayoutProps) {
  const { t } = useTranslation(['auth', 'common']);

  return (
    <div className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden ambient-mesh">
      <SeoHead title={`${title} | Routine`} description={subtitle} noIndex />
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-24 start-1/4 h-80 w-80 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, var(--orb-1) 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-24 end-1/4 h-80 w-80 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, var(--orb-2) 0%, transparent 70%)' }}
        />
      </div>

      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-4 sm:px-8 sm:py-5">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-1.5 text-xs sm:text-sm font-semibold text-[var(--text-secondary)] no-underline transition-colors hover:text-[var(--color-primary)]"
        >
          <ArrowLeft className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
          <span>{t('auth:backHome')}</span>
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeSwitcher />
          <LanguageSwitcher />
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 items-center justify-center px-3 sm:px-4 py-5 sm:py-6">
        <div className="anim-slide-up w-full">
          <GlassCard className="p-5 sm:p-8">
            <div className="mb-6 text-start">
              <div className="mb-3 flex justify-center">
                <BrandLogo size="md" />
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-primary)]">
                {badge}
              </span>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                {title}
              </h1>
              <p className="mt-1.5 text-sm text-[var(--text-muted)]">{subtitle}</p>
            </div>

            {children}
          </GlassCard>
        </div>
      </main>

      <LocalizedFooter className="relative z-10" />
    </div>
  );
}
