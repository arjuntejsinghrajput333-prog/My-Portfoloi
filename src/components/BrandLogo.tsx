interface BrandLogoProps {
  variant?: 'light' | 'dark';
  label?: string;
  size?: 'md' | 'lg';
  className?: string;
}

export function BrandLogo({
  variant = 'dark',
  label = 'Arjun Rajput',
  size = 'md',
  className = '',
}: BrandLogoProps) {
  const isLight = variant === 'light';
  const isLarge = size === 'lg';

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap shrink-0 select-none ${
        isLarge ? 'gap-3 sm:gap-3.5' : 'gap-2.5'
      } ${className}`}
    >
      <svg
        width={isLarge ? 36 : 24}
        height={isLarge ? 32 : 22}
        viewBox="0 0 28 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`shrink-0 ${
          isLarge ? 'w-7 h-6 sm:w-9 sm:h-8' : 'w-6 h-[22px]'
        }`}
      >
        <path
          d="M19.5 4.2C16.8 4.2 14.5 6.4 13.4 9.7C12.3 13 10.6 15.6 8.1 15.6C5.9 15.6 4.4 14 4.4 11.9C4.4 9.7 6.1 8 8.3 8C10.9 8 13.1 10.6 15.4 14.3C17.1 17 19.2 19.4 22.8 19.4"
          stroke={isLight ? '#FFFFFF' : '#F97316'}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M22.2 4.6C19.8 7.4 17.6 11.8 15.4 15.4C13.6 18.3 11.3 19.8 8.3 19.8C5.1 19.8 2.8 17.2 2.8 13.6"
          stroke={isLight ? '#FFFFFF' : '#EA580C'}
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.88"
        />
      </svg>

      <span
        className={
          isLarge
            ? 'text-[27px] sm:text-[34px] lg:text-[38px] tracking-[-0.02em] leading-none'
            : 'text-[19px] sm:text-[21px] tracking-[-0.02em] leading-none'
        }
        style={{
          color: isLight ? '#FFFFFF' : '#1F2937',
          fontFamily: 'Georgia, "Times New Roman", serif',
          fontWeight: isLarge ? 500 : 400,
        }}
      >
        {label}
      </span>
    </span>
  );
}
