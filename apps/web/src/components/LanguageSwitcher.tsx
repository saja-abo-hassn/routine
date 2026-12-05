import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { updatePreferencesApi } from '../features/auth/authApi';
import { useAuthStore } from '../stores/authStore';
import { useUiStore } from '../stores/uiStore';

interface LanguageSwitcherProps {
  className?: string;
}

export function LanguageSwitcher({ className = '' }: LanguageSwitcherProps) {
  const { t, i18n } = useTranslation('common');
  const storeLanguage = useUiStore((state) => state.language);
  const setUiLanguage = useUiStore((state) => state.setLanguage);
  const authStatus = useAuthStore((state) => state.status);

  const currentLang = i18n.language === 'ar' ? 'ar' : storeLanguage;
  const nextLang = currentLang === 'en' ? 'ar' : 'en';

  const handleToggle = () => {
    setUiLanguage(nextLang);
    if (authStatus === 'authenticated') {
      void updatePreferencesApi({ preferredLanguage: nextLang }).catch(() => undefined);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={t('controls.switchLanguage')}
      className={`inline-flex items-center gap-2 min-h-10 rounded-full border border-[var(--glass-border)] bg-white/85 px-4 text-sm font-semibold text-[var(--text-primary)] shadow-sm backdrop-blur-md transition-all duration-150 hover:border-[var(--color-primary-vivid)]/40 hover:bg-white cursor-pointer ${className}`}
    >
      <Globe className="h-4 w-4 text-[var(--color-primary-vivid)]" aria-hidden="true" />
      <span>{t('controls.switchLanguage')}</span>
    </button>
  );
}
