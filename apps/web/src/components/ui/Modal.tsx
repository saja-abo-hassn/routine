import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { GlassCard } from './GlassCard';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export function Modal({ open, onClose, title, children }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        onClick={onClose}
        className="anim-fade-in fixed inset-0 bg-[var(--backdrop-overlay)] backdrop-blur-sm"
      />

      <div className="anim-scale-in relative z-10 w-full max-w-lg max-h-[90svh] overflow-y-auto">
        <GlassCard className="p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="min-w-0 break-words text-lg font-extrabold text-[var(--text-primary)]">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {children}
        </GlassCard>
      </div>
    </div>
  );
}
