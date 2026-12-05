import type { HTMLAttributes, ReactNode } from 'react';

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  variant?: 'default' | 'strong';
}

export function GlassCard({
  children,
  variant = 'strong',
  className = '',
  ...props
}: GlassCardProps) {
  const surfaceClass = variant === 'strong' ? 'glass-surface-strong' : 'glass-surface';
  return (
    <div
      className={`${surfaceClass} rounded-[24px] transition-shadow duration-200 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
