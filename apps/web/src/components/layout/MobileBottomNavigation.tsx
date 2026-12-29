import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { WORKSPACE_NAV_ITEMS } from './DesktopSidebar';

export function MobileBottomNavigation() {
  const { t } = useTranslation('common');
  return (
    <nav className="mobile-bottom-nav items-center" aria-label={t('navigation.mobileLabel')}>
      {WORKSPACE_NAV_ITEMS.map(({ key, path, Icon }) => (
        <NavLink
          key={path}
          to={path}
          className={({ isActive }) =>
            `mobile-nav-link gap-1.5 ${isActive ? 'is-active' : ''}`
          }
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t(`navigation.${key}`)}</span>
        </NavLink>
      ))}
    </nav>
  );
}
