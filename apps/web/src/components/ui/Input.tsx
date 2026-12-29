import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  leadingIcon?: ReactNode | undefined;
  showPasswordToggle?: boolean | undefined;
  showPasswordLabel?: string | undefined;
  hidePasswordLabel?: string | undefined;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    error,
    hint,
    leadingIcon,
    showPasswordToggle = false,
    showPasswordLabel = 'Show password',
    hidePasswordLabel = 'Hide password',
    type = 'text',
    id,
    className = '',
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const [revealed, setRevealed] = useState(false);

  const isPassword = type === 'password' && showPasswordToggle;
  const resolvedType = isPassword ? (revealed ? 'text' : 'password') : type;

  return (
    <div className="flex flex-col gap-1.5 text-start">
      <label
        htmlFor={inputId}
        className="text-sm font-semibold text-[var(--text-primary)] select-none"
      >
        {label}
      </label>

      <div className="relative flex items-center">
        {leadingIcon ? (
          <span
            className="pointer-events-none absolute start-3.5 flex items-center text-[var(--text-muted)]"
            aria-hidden="true"
          >
            {leadingIcon}
          </span>
        ) : null}

        <input
          ref={ref}
          id={inputId}
          type={resolvedType}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`w-full min-h-11 rounded-xl border bg-[var(--surface-input)] py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/75 transition-colors duration-150 focus:outline-none focus:ring-2 ${
            leadingIcon ? 'ps-10' : 'ps-3.5'
          } ${isPassword ? 'pe-12' : 'pe-3.5'} ${
            error
              ? 'border-[var(--color-danger)] focus:border-[var(--color-danger)] focus:ring-[var(--color-danger)]/20'
              : 'border-[var(--glass-border)] focus:border-[var(--color-primary-vivid)] focus:ring-[var(--color-primary-vivid)]/20'
          } ${className}`}
          {...props}
        />

        {isPassword ? (
          <button
            type="button"
            onClick={() => setRevealed((prev) => !prev)}
            aria-label={revealed ? hidePasswordLabel : showPasswordLabel}
            className="absolute end-1 inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-muted)] transition-colors hover:bg-[var(--color-primary-soft)]/50 hover:text-[var(--color-primary)] cursor-pointer"
          >
            {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        ) : null}
      </div>

      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-[var(--color-danger)]">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-[var(--text-muted)]">{hint}</p>
      ) : null}
    </div>
  );
});
