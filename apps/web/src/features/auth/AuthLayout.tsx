import { ArrowLeft } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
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
  const reduceMotion = useReducedMotion();

  return (
    <div className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden ambient-mesh">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-24 start-1/4 h-80 w-80 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #6D28D9 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-24 end-1/4 h-80 w-80 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #DB2777 0%, transparent 70%)' }}
        />
      </div>

      <header className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-5 py-5 sm:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 justify-self-start text-sm font-semibold text-[var(--text-secondary)] no-underline transition-colors hover:text-[var(--color-primary)]"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          <span>{t('auth:backHome')}</span>
        </Link>

        <Link to="/" className="justify-self-center no-underline">
          <BrandLogo size="sm" />
        </Link>

        <div className="justify-self-end">
          <LanguageSwitcher />
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4 py-6">
        <motion.div
          className="w-full"
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <GlassCard className="p-6 sm:p-8">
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
        </motion.div>
      </main>

      <LocalizedFooter className="relative z-10" />
    </div>
  );
}
