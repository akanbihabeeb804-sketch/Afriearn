import React from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark' | 'icon';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const UPLOADED_LOGO_PATH = '/assets/aistudio/photo_2026-12-24_23-53-32_033884da.jpg';

export function AfricaMapIcon({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="afriMapGrad" x1="12" y1="8" x2="66" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00A651" />
          <stop offset="52%" stopColor="#FFD400" />
          <stop offset="100%" stopColor="#FF8A00" />
        </linearGradient>
        <linearGradient id="afriArrowGrad" x1="20" y1="48" x2="68" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#008A43" />
          <stop offset="100%" stopColor="#00C45F" />
        </linearGradient>
      </defs>
      <path
        d="M23 11L41 10L48 19L58 21L60 28L53 38L49 48L46 61L39 70L34 62L33 49L28 43L18 39L12 31L13 20L23 11Z"
        fill="url(#afriMapGrad)"
      />
      <path d="M55 54L60 51L59 63L55 66L53 60L55 54Z" fill="#00A651" />
      <path
        d="M29 31C32 25 40 24 45 28"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.92"
      />
      <path
        d="M22 46L34 35L42 42L62 20"
        stroke="#132238"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.22"
      />
      <path
        d="M22 45L34 34L42 41L63 19"
        stroke="url(#afriArrowGrad)"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M52 19H63V30"
        stroke="#00C45F"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BrandLogo({ variant = 'light', size = 'md', className = '' }: BrandLogoProps) {
  if (variant === 'icon') {
    const iconSizes = {
      sm: 'w-8 h-8',
      md: 'w-10 h-10',
      lg: 'w-14 h-14',
    };
    return <AfricaMapIcon className={`${iconSizes[size]} shrink-0 ${className}`} />;
  }

  if (variant === 'dark') {
    const textSizes = {
      sm: 'text-xl',
      md: 'text-2xl',
      lg: 'text-3xl sm:text-4xl',
    };
    const mottoSizes = {
      sm: 'text-[9px] tracking-[0.22em]',
      md: 'text-[10px] tracking-[0.24em]',
      lg: 'text-xs tracking-[0.28em]',
    };
    const iconSizes = {
      sm: 'w-8 h-8',
      md: 'w-10 h-10',
      lg: 'w-14 h-14',
    };
    return (
      <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
        <div className="flex flex-col leading-none">
          <div className={`font-display font-extrabold tracking-tight ${textSizes[size]}`}>
            <span className="text-white">Afri</span>
            <span className="text-[#00C45F]">Earn</span>
          </div>
          <span className={`text-white/90 font-medium mt-1 whitespace-nowrap ${mottoSizes[size]}`}>
            Earn. Learn. Rise.
          </span>
        </div>
        <AfricaMapIcon className={`${iconSizes[size]} shrink-0`} />
      </div>
    );
  }

  // Light variant: crops the square JPEG whitespace cleanly so the uploaded logo fills header & forms sharply
  const boxSizes = {
    sm: 'h-9 w-[124px]',
    md: 'h-12 w-[166px]',
    lg: 'h-15 w-[208px]',
  };
  return (
    <div className={`relative overflow-hidden shrink-0 select-none ${boxSizes[size]} ${className}`}>
      <img
        src={UPLOADED_LOGO_PATH}
        alt="AfriEarn — Earn. Learn. Rise."
        className="absolute left-1/2 top-[51%] w-[108%] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain mix-blend-multiply"
        referrerPolicy="no-referrer"
      />
    </div>
  );
}
