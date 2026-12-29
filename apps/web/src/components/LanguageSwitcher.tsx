import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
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
  const location = useLocation();
  const navigate = useNavigate();

  const currentLang = i18n.language === 'ar' ? 'ar' : storeLanguage;
  const nextLang = currentLang === 'en' ? 'ar' : 'en';

  const handleToggle = () => {
    setUiLanguage(nextLang);
    if (location.pathname === '/ar' || location.pathname === '/en') {
      void navigate(`/${nextLang}`, { replace: true });
    }
    if (authStatus === 'authenticated') {
      void updatePreferencesApi({ preferredLanguage: nextLang }).catch(() => undefined);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={t('controls.switchLanguage')}
      className={`inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-[var(--glass-border)] bg-[var(--surface-pill)] px-2.5 sm:px-4 text-xs sm:text-sm font-semibold text-[var(--text-primary)] shadow-sm backdrop-blur-md transition-all duration-150 hover:border-[var(--color-primary-vivid)]/45 hover:bg-[var(--surface-hover)] cursor-pointer ${className}`}
    >
      <Globe className="h-4 w-4 shrink-0 text-[var(--color-primary-vivid)]" aria-hidden="true" />
      <span className="hidden sm:inline">{t('controls.switchLanguage')}</span>
    </button>
  );
}
