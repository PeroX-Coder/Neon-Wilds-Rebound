import React from 'react';

export const RiftShardIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <polygon
      points="12,2 20,10 12,22 4,10"
      fill="#35E9FF"
      stroke="#11132A"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <polygon points="12,2 16,10 12,22 8,10" fill="#B5F8FF" opacity="0.65" />
    <polyline points="4,10 12,12 20,10" fill="none" stroke="#11132A" strokeWidth="1.4" />
  </svg>
);

export const PrismFragmentIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <polygon
      points="12,2 21,7 19,18 12,22 5,18 3,7"
      fill="#FF73C8"
      stroke="#11132A"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <polygon points="12,2 18,9 12,15 6,9" fill="#9D78FF" opacity="0.85" />
    <circle cx="12" cy="10" r="2.2" fill="#FFE36B" />
  </svg>
);

export const GameLogoLockup: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <svg
    viewBox="0 0 520 132"
    className={compact ? 'w-56 h-auto' : 'w-full max-w-[440px] h-auto'}
    role="img"
    aria-label="Neon Wilds: Riftbound"
  >
    {/* Subtle geometric Rift diamond emblem behind wordmark */}
    <g transform="translate(48, 66)">
      <polygon
        points="0,-46 38,0 0,46 -38,0"
        fill="#17172D"
        stroke="#35E9FF"
        strokeWidth="3.5"
      />
      <polygon points="0,-30 24,0 0,30 -24,0" fill="#9D78FF" opacity="0.4" />
      <polygon points="0,-20 15,0 0,20 -15,0" fill="#35E9FF" />
      <circle cx="0" cy="0" r="6" fill="#FFE36B" />
    </g>

    <text
      x="104"
      y="62"
      fontFamily="Space Grotesk, system-ui, sans-serif"
      fontWeight="700"
      fontSize="44"
      letterSpacing="2"
      fill="#F5F4FF"
      stroke="#111228"
      strokeWidth="6"
      paintOrder="stroke fill"
    >
      NEON WILDS
    </text>
    <rect x="106" y="74" width="388" height="3" rx="1.5" fill="#FF73C8" />
    <text
      x="106"
      y="108"
      fontFamily="Space Grotesk, system-ui, sans-serif"
      fontWeight="700"
      fontSize="26"
      letterSpacing="9"
      fill="#35E9FF"
      stroke="#111228"
      strokeWidth="4"
      paintOrder="stroke fill"
    >
      RIFTBOUND
    </text>
  </svg>
);
