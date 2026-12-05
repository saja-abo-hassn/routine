type BrandLogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CLASSES: Record<BrandLogoSize, string> = {
  xs: 'h-9 w-9',
  sm: 'h-11 w-11 sm:h-12 sm:w-12',
  md: 'h-14 w-14 sm:h-16 sm:w-16',
  lg: 'h-20 w-20 sm:h-24 sm:w-24',
  xl: 'h-24 w-24 sm:h-28 sm:w-28',
};

interface BrandLogoProps {
  size?: BrandLogoSize;
  className?: string;
}

export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center bg-transparent ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src="/logo.png"
        alt="Routine"
        className="block h-full w-full object-contain"
      />
    </span>
  );
}
