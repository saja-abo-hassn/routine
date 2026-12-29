import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'brand-gradient-bg text-white font-semibold shadow-[0_12px_28px_-8px_rgba(91,33,182,0.42)] hover:brightness-[1.04] border border-transparent',
  secondary:
    'bg-[var(--surface-strong)] text-[var(--text-primary)] font-semibold border border-[var(--glass-border)] shadow-sm hover:border-[var(--color-primary-vivid)]/45 hover:bg-[var(--surface-hover)]',
  ghost:
    'bg-transparent text-[var(--text-secondary)] font-medium border border-transparent hover:bg-[var(--color-primary-soft)]/60 hover:text-[var(--color-primary)]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-11 px-4 text-sm gap-1.5',
  md: 'min-h-11 px-5 text-sm gap-2',
  lg: 'min-h-12 px-7 text-base gap-2.5',
};

const BASE_CLASS =
  'inline-flex items-center justify-center rounded-full transition-[transform,opacity,background-color,border-color,color,filter] duration-150 active:scale-[0.98] disabled:active:scale-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary-vivid)] disabled:opacity-55 disabled:cursor-not-allowed select-none';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={`${BASE_CLASS} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={`${BASE_CLASS} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} no-underline ${className}`}
      {...props}
    >
      {children}
    </Link>
  );
}
