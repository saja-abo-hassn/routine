import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface PaginationBarProps {
  page: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
}

export function PaginationBar({
  page,
  totalItems,
  pageSize,
  onPageChange,
}: PaginationBarProps) {
  const { t } = useTranslation('common');
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalPages <= 1) return null;

  const safePage = Math.min(Math.max(1, page), totalPages);

  return (
    <nav
      aria-label="Pagination"
      className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--glass-border)] pt-3"
    >
      <button
        type="button"
        disabled={safePage <= 1}
        onClick={() => onPageChange(safePage - 1)}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--glass-border)] bg-[var(--surface-pill)] px-3.5 text-xs font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--color-primary-vivid)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
      >
        <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        <span>{t('pagination.previous')}</span>
      </button>

      <span className="text-xs font-bold text-[var(--text-muted)] tabular-nums">
        {t('pagination.pageOf', { page: safePage, totalPages })}
      </span>

      <button
        type="button"
        disabled={safePage >= totalPages}
        onClick={() => onPageChange(safePage + 1)}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--glass-border)] bg-[var(--surface-pill)] px-3.5 text-xs font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--color-primary-vivid)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
      >
        <span>{t('pagination.next')}</span>
        <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
      </button>
    </nav>
  );
}
