import { Check, Clock, MoonStar, Sun, Sunset } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ResolvedTheme, ThemePreference } from '@routine/shared';
import { usePreferencesStore } from '../state/preferences';

const MODE_ORDER: readonly ThemePreference[] = ['light', 'sunset', 'dark', 'auto'];

function ThemeIcon({ mode, className = 'h-4 w-4' }: { mode: ThemePreference; className?: string }) {
  if (mode === 'sunset') return <Sunset className={className} aria-hidden="true" />;
  if (mode === 'dark') return <MoonStar className={className} aria-hidden="true" />;
  if (mode === 'auto') return <Clock className={className} aria-hidden="true" />;
  return <Sun className={className} aria-hidden="true" />;
}

function getResolvedLabelKey(resolved: ResolvedTheme): string {
  if (resolved === 'sunset') return 'controls.themes.sunsetShort';
  if (resolved === 'dark') return 'controls.themes.dark';
  return 'controls.themes.light';
}

interface ThemeSwitcherProps {
  className?: string;
}

export function ThemeSwitcher({ className = '' }: ThemeSwitcherProps) {
  const { t } = useTranslation('common');
  const theme = usePreferencesStore((state) => state.theme);
  const resolvedTheme = usePreferencesStore((state) => state.resolvedTheme);
  const setTheme = usePreferencesStore((state) => state.setTheme);

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const activeLabel =
    theme === 'auto'
      ? t('controls.themes.auto')
      : theme === 'sunset'
        ? t('controls.themes.sunsetShort')
        : t(`controls.themes.${theme}`);

  return (
    <div ref={containerRef} className={`relative inline-flex shrink-0 ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('controls.themes.label')}
        className="relative inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full border border-[var(--glass-border)] bg-[var(--surface-pill)] px-3 sm:px-3.5 text-xs sm:text-sm font-semibold text-[var(--text-primary)] shadow-sm backdrop-blur-md transition-all duration-150 hover:border-[var(--color-primary-vivid)]/45 hover:bg-[var(--surface-hover)] cursor-pointer"
      >
        <ThemeIcon
          mode={theme === 'auto' ? resolvedTheme : theme}
          className="h-4 w-4 text-[var(--color-primary)] shrink-0"
        />
        {theme === 'auto' ? (
          <span
            className="absolute top-2 end-2 h-2 w-2 rounded-full bg-[var(--color-accent)] sm:hidden"
            aria-hidden="true"
          />
        ) : null}
        <span className="hidden sm:inline whitespace-nowrap">{activeLabel}</span>
      </button>

      {open ? (
        <div
          role="menu"
          aria-label={t('controls.themes.label')}
          className="glass-surface-strong absolute end-0 top-[calc(100%+0.5rem)] z-50 w-60 max-w-[calc(100vw-1.5rem)] rounded-2xl p-2 shadow-xl"
        >
          <p className="m-0 px-3 pb-1.5 pt-1 text-start text-[11px] font-bold text-[var(--text-muted)]">
            {t('controls.themes.label')}
          </p>
          <div className="flex flex-col gap-1">
            {MODE_ORDER.map((mode) => {
              const isSelected = theme === mode;
              const label = t(`controls.themes.${mode}`);
              return (
                <button
                  key={mode}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  onClick={() => {
                    setTheme(mode);
                    setOpen(false);
                  }}
                  className={`flex min-h-11 w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-start text-sm font-semibold transition-colors cursor-pointer border-0 ${
                    isSelected
                      ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                      : 'bg-transparent text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <ThemeIcon
                      mode={mode}
                      className={`h-4 w-4 shrink-0 ${
                        isSelected ? 'text-[var(--color-primary)]' : 'text-[var(--text-secondary)]'
                      }`}
                    />
                    <span className="min-w-0">
                      <span className="block truncate">{label}</span>
                      {mode === 'auto' ? (
                        <span className="block text-[11px] font-normal text-[var(--text-muted)]">
                          {t('controls.themes.nowActive', {
                            mode: t(getResolvedLabelKey(resolvedTheme)),
                          })}
                        </span>
                      ) : null}
                    </span>
                  </span>
                  {isSelected ? (
                    <Check className="h-4 w-4 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
                  ) : null}
                </button>
              );
            })}
          </div>
          <p className="m-0 mt-1.5 border-t border-[var(--glass-border)] px-3 pt-2 pb-1 text-start text-[11px] text-[var(--text-muted)]">
            {t('controls.themes.autoHint')}
          </p>
        </div>
      ) : null}
    </div>
  );
}
