import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  message: string;
  action?: ReactNode;
}

export function EmptyState({ icon, message, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--glass-border)] bg-[var(--surface-subtle)] px-6 py-8 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--color-primary-soft)]/70 text-[var(--color-primary)]">
        {icon}
      </div>
      <p className="max-w-sm text-sm text-[var(--text-muted)]">{message}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
