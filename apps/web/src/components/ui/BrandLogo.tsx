import { useTranslation } from 'react-i18next';

type BrandLogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const ICON_SIZE_CLASSES: Record<BrandLogoSize, string> = {
  xs: 'w-8',
  sm: 'w-9 sm:w-10',
  md: 'w-11 sm:w-12',
  lg: 'w-12 sm:w-14',
  xl: 'w-14 sm:w-16',
};

const TEXT_SIZE_CLASSES: Record<BrandLogoSize, string> = {
  xs: 'text-base',
  sm: 'text-lg sm:text-xl',
  md: 'text-xl sm:text-2xl',
  lg: 'text-2xl sm:text-[1.65rem]',
  xl: 'text-2xl sm:text-3xl',
};

interface BrandLogoProps {
  size?: BrandLogoSize;
  iconOnly?: boolean;
  className?: string;
}

export function BrandLogo({ size = 'md', iconOnly = false, className = '' }: BrandLogoProps) {
  const { t } = useTranslation('common');

  return (
    <span
      className={`brand-logo-shell inline-flex shrink-0 items-center justify-center gap-2.5 bg-transparent ${className}`.trim()}
    >
      <img
        src="/logo-icon.svg"
        width={350}
        height={244}
        decoding="async"
        alt={iconOnly ? t('brand') : ''}
        aria-hidden={iconOnly ? undefined : 'true'}
        draggable={false}
        className={`block h-auto shrink-0 bg-transparent ${ICON_SIZE_CLASSES[size]}`}
      />
      {!iconOnly ? (
        <span
          className={`brand-logo-text font-extrabold leading-tight tracking-tight text-[var(--text-primary)] ${TEXT_SIZE_CLASSES[size]}`}
        >
          {t('brand')}
        </span>
      ) : null}
    </span>
  );
}
