import { useTranslation } from 'react-i18next';

export function LocalizedFooter({ className = '' }: { className?: string }) {
  const { t } = useTranslation('common');
  return (
    <footer
      className={`py-5 px-4 text-center text-xs sm:text-sm font-medium text-[var(--text-muted)] ${className}`}
    >
      <p className="m-0">{t('footer')}</p>
    </footer>
  );
}
