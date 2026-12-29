import { useEffect, useState } from 'react';

type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-20 w-20 text-2xl',
};

const SIZE_PIXELS: Record<AvatarSize, number> = {
  sm: 36,
  md: 44,
  lg: 56,
  xl: 80,
};

interface UserAvatarProps {
  name: string;
  avatarUrl?: string | null | undefined;
  size?: AvatarSize;
  className?: string;
}

function isSafeAvatarSrc(src: string | null | undefined): src is string {
  if (!src) return false;
  if (/^data:image\/(png|jpeg|jpg|webp|avif);base64,/i.test(src)) return true;
  try {
    return new URL(src).protocol === 'https:';
  } catch {
    return false;
  }
}

export function UserAvatar({ name, avatarUrl, size = 'md', className = '' }: UserAvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [avatarUrl]);

  const initial = (name.trim().slice(0, 1) || '?').toUpperCase();
  const safeSrc = isSafeAvatarSrc(avatarUrl) ? avatarUrl : null;
  const showImage = Boolean(safeSrc) && !failed;
  const px = SIZE_PIXELS[size];

  if (showImage && safeSrc) {
    return (
      <img
        src={safeSrc}
        alt={name}
        width={px}
        height={px}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`shrink-0 rounded-full border border-[var(--glass-border)] object-cover bg-[var(--color-primary-soft)] ${SIZE_CLASSES[size]} ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`brand-gradient-bg inline-flex shrink-0 items-center justify-center rounded-full font-extrabold text-white select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      {initial}
    </span>
  );
}
