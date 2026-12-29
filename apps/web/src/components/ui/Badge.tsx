import type { ReactNode } from 'react';

type BadgeTone = 'violet' | 'rose' | 'success' | 'warning' | 'neutral';

const TONE_CLASSES: Record<BadgeTone, string> = {
  violet: 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/15',
  rose: 'bg-[var(--color-accent-soft)] text-[var(--color-accent)] border-[var(--color-accent)]/15',
  success: 'bg-[var(--color-success-soft)] text-[var(--color-success)] border-[var(--color-success)]/15',
  warning: 'bg-[var(--color-warning-soft)] text-[var(--color-warning)] border-[var(--color-warning)]/15',
  neutral: 'bg-[var(--surface-neutral-badge)] text-[var(--text-secondary)] border-[var(--border-neutral-badge)]',
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'violet', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
