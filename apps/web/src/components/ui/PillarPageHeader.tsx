import { ArrowLeft } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

interface PillarPageHeaderProps {
  icon: ReactNode;
  title: string;
  subtitle: string;
  actions?: ReactNode;
}

export function PillarPageHeader({ icon, title, subtitle, actions }: PillarPageHeaderProps) {
  const { t } = useTranslation('pillars');
  const reduceMotion = useReducedMotion();

  return (
    <motion.header
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.35 }}
      className="mb-6 flex flex-col gap-4 border-b border-[var(--glass-border)] pb-5 sm:flex-row sm:items-end sm:justify-between"
    >
      <div className="text-start">
        <Link
          to="/dashboard"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] no-underline hover:text-[var(--color-accent)]"
        >
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          <span>{t('backToDashboard')}</span>
        </Link>

        <div className="flex items-center gap-3">
          <span
            className="brand-gradient-bg inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
            aria-hidden="true"
          >
            {icon}
          </span>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {title}
            </h1>
            <p className="mt-0.5 text-sm text-[var(--text-muted)]">{subtitle}</p>
          </div>
        </div>
      </div>

      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </motion.header>
  );
}
