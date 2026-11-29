import React from 'react';

interface EvoraLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export const EvoraLogo: React.FC<EvoraLogoProps> = ({
  size = 'md',
  showWordmark = true,
  className = '',
}) => {
  const iconDims =
    size === 'sm' ? 'w-9 h-8' : size === 'lg' ? 'w-14 h-12' : 'w-11 h-9';
  const textSize =
    size === 'sm'
      ? 'text-lg sm:text-xl'
      : size === 'lg'
      ? 'text-3xl'
      : 'text-2xl';

  return (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      {/* Aesthetic Pixel-Blue EVORA Camera + Mic Emblem */}
      <svg
        viewBox="0 0 64 52"
        className={`${iconDims} shrink-0`}
        fill="none"
        aria-hidden="true"
      >
        {/* Joyful Pixel Rays (Top Right) */}
        <rect x="40" y="3" width="4" height="7" rx="1" fill="#FBDF54" />
        <rect x="48" y="4" width="4" height="7" rx="1" transform="rotate(18 48 4)" fill="#F04F52" />
        <rect x="54" y="10" width="7" height="4" rx="1" transform="rotate(-12 54 10)" fill="#12BAAA" />

        {/* Left Camera Half (#377EC0 + #5460AC) */}
        <path
          d="M8 20 C8 16.5 10.8 14 14 14 H18 L21 10 H31 L33 14 H35 V44 H14 C10.8 44 8 41.2 8 38 Z"
          fill="#377EC0"
        />
        <rect x="12" y="38" width="23" height="6" rx="2" fill="#5460AC" />
        {/* Shutter Button & Viewfinder */}
        <rect x="21" y="12.5" width="9" height="3" rx="1" fill="#9FD2D6" />
        <rect x="12" y="18" width="6" height="3.5" rx="1.2" fill="#FFFFFF" />
        {/* Camera Lens */}
        <circle cx="23" cy="29" r="9.5" fill="#FFFFFF" />
        <circle cx="23" cy="29" r="6.5" fill="#0F2347" />
        <circle cx="21" cy="27" r="2.2" fill="#9FD2D6" />

        {/* Right Stage Mic Half (#F7891F + #FBDF54 highlight) */}
        <path
          d="M35 14 H48 C51.5 14 54 16.8 54 20 V38 C54 41.2 51.5 44 48 44 H35 Z"
          fill="#F7891F"
        />
        <path
          d="M44 14 H49 C52 14 54 16.8 54 20 V36 H50 V22 C50 18.5 47.5 17 44 17 Z"
          fill="#FBDF54"
        />
        {/* Crisp White Stage Microphone Icon */}
        <rect x="40" y="19" width="8" height="12" rx="4" fill="#FFFFFF" />
        <line x1="44" y1="22" x2="48" y2="22" stroke="#5460AC" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="44" y1="25" x2="48" y2="25" stroke="#5460AC" strokeWidth="1.6" strokeLinecap="round" />
        <path
          d="M38.5 27 C38.5 31 40.8 33.5 44 33.5 C47.2 33.5 49.5 31 49.5 27"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line x1="44" y1="33.5" x2="44" y2="38" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="40.5" y1="38.5" x2="47.5" y2="38.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      </svg>

      {showWordmark && (
        <span
          className={`font-pixel ${textSize} tracking-wider leading-none text-[#0F2347] inline-flex items-baseline`}
        >
          <span>EVOR</span>
          <span className="relative inline-block text-[#377EC0]">
            A
            <span
              className="absolute left-1/2 bottom-[3px] -translate-x-1/2 w-1.5 h-1.5 rounded-[1px] bg-[#FBDF54]"
              aria-hidden="true"
            />
          </span>
        </span>
      )}
    </span>
  );
};
