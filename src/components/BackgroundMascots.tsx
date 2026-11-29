import React from 'react';

export const BackgroundMascots: React.FC = () => {
  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Subtle Blue Corner Accents so the middle of the page stays calm & uncluttered */}
      <div
        className="absolute top-[10%] left-[3%] w-24 h-24 blur-[5px] opacity-30 float-a"
        style={{ '--r': '-12deg' } as React.CSSProperties}
      >
        <svg viewBox="0 0 80 80" fill="none">
          <rect x="12" y="24" width="56" height="40" rx="12" fill="#377EC0" />
          <rect x="28" y="16" width="24" height="10" rx="4" fill="#9FD2D6" />
          <circle cx="40" cy="44" r="13" fill="#FFF" />
          <circle cx="40" cy="44" r="8" fill="#5460AC" />
        </svg>
      </div>

      <div
        className="absolute top-[12%] right-[4%] w-20 h-20 blur-[5px] opacity-28 float-b"
        style={{ '--r': '14deg' } as React.CSSProperties}
      >
        <svg viewBox="0 0 80 80" fill="none">
          <circle cx="46" cy="28" r="14" fill="#F7891F" />
          <rect
            x="22"
            y="36"
            width="12"
            height="28"
            rx="5"
            transform="rotate(35 22 36)"
            fill="#5460AC"
          />
        </svg>
      </div>

      <div
        className="hidden lg:block absolute bottom-[10%] right-[4%] w-22 h-22 blur-[5px] opacity-25 float-a"
        style={{ '--r': '-10deg' } as React.CSSProperties}
      >
        <svg viewBox="0 0 80 80" fill="none">
          <rect x="14" y="18" width="52" height="48" rx="14" fill="#377EC0" />
          <rect x="24" y="40" width="10" height="10" rx="3" fill="#FBDF54" />
          <rect x="46" y="40" width="10" height="10" rx="3" fill="#12BAAA" />
        </svg>
      </div>
    </div>
  );
};
