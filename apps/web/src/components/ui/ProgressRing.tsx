import { useId } from 'react';

interface ProgressRingProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  variant?: 'default' | 'filled';
  className?: string;
}

export function ProgressRing({
  value,
  size = 112,
  strokeWidth = 9,
  label,
  variant = 'default',
  className = '',
}: ProgressRingProps) {
  const gradientId = useId();
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const isFilled = variant === 'filled';
  const innerSize = Math.round(size * 0.64);

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? `${clamped}%`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--color-primary)" />
            <stop offset="55%" stopColor="var(--color-primary-vivid)" />
            <stop offset="100%" stopColor="var(--color-accent)" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isFilled ? 'color-mix(in srgb, var(--color-primary) 16%, transparent)' : 'rgba(109, 40, 217, 0.12)'}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      {isFilled ? (
        <span
          className="brand-gradient-bg absolute flex items-center justify-center rounded-full border border-white/25 text-sm font-extrabold text-white shadow-sm tabular-nums"
          style={{ width: innerSize, height: innerSize }}
        >
          {clamped}%
        </span>
      ) : (
        <span className="absolute text-lg font-extrabold text-[var(--text-primary)] tabular-nums">
          {clamped}%
        </span>
      )}
    </div>
  );
}
