import React from 'react';

export function CarToken({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect x="2" y="10" width="20" height="7" rx="3" fill="currentColor" opacity="0.85" />
      <rect x="4" y="7" width="7" height="5" rx="2" fill="currentColor" opacity="0.6" />
      <circle cx="7" cy="18" r="2" fill="white" opacity="0.5" />
      <circle cx="17" cy="18" r="2" fill="white" opacity="0.5" />
      <rect x="13" y="8" width="4" height="3" rx="1" fill="white" opacity="0.3" />
    </svg>
  );
}

export function DragonToken({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 2c-2 0-4 1-5 3l-1 4c0 2 1 3 2 4l-3 4c-1 1 0 3 2 3h2l1-3h4l1 3h2c2 0 3-2 2-3l-3-4c1-1 2-2 2-4l-1-4c-1-2-3-3-5-3z" fill="currentColor" opacity="0.85" />
      <circle cx="10" cy="9" r="1.5" fill="white" opacity="0.6" />
      <circle cx="14" cy="9" r="1.5" fill="white" opacity="0.6" />
      <path d="M9 14c1 1 2 1 3 0s2-1 3 0" stroke="white" strokeWidth="0.8" opacity="0.4" fill="none" />
    </svg>
  );
}

export function TrainToken({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect x="4" y="4" width="16" height="14" rx="3" fill="currentColor" opacity="0.85" />
      <rect x="6" y="6" width="5" height="5" rx="1" fill="white" opacity="0.3" />
      <rect x="13" y="6" width="5" height="5" rx="1" fill="white" opacity="0.3" />
      <rect x="6" y="13" width="12" height="3" rx="1" fill="currentColor" opacity="0.6" />
      <circle cx="8" cy="19" r="1.5" fill="white" opacity="0.5" />
      <circle cx="16" cy="19" r="1.5" fill="white" opacity="0.5" />
      <rect x="10" y="2" width="4" height="3" rx="1" fill="currentColor" opacity="0.5" />
    </svg>
  );
}

export function CrownToken({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M3 18l2-10 5 5 2-7 2 7 5-5 2 10H3z" fill="currentColor" opacity="0.85" />
      <circle cx="5" cy="7" r="1.5" fill="white" opacity="0.6" />
      <circle cx="12" cy="4" r="1.5" fill="white" opacity="0.6" />
      <circle cx="19" cy="7" r="1.5" fill="white" opacity="0.6" />
      <rect x="3" y="18" width="18" height="3" rx="1" fill="currentColor" opacity="0.6" />
    </svg>
  );
}

export function TrophyToken({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M7 4h10v8c0 3-2 5-5 5s-5-2-5-5V4z" fill="currentColor" opacity="0.85" />
      <path d="M7 6H4v3c0 2 1 3 3 3h0" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.6" />
      <path d="M17 6h3v3c0 2-1 3-3 3h0" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.6" />
      <rect x="10" y="17" width="4" height="2" rx="0.5" fill="currentColor" opacity="0.6" />
      <rect x="7" y="19" width="10" height="2" rx="1" fill="currentColor" opacity="0.5" />
      <circle cx="12" cy="9" r="2" fill="white" opacity="0.4" />
    </svg>
  );
}

export function StarToken({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="currentColor" opacity="0.85" />
      <path d="M12 6l1.5 3 3.5.5-2.5 2.5.5 3.5L12 13.5 9 15.5l.5-3.5L7 9.5l3.5-.5z" fill="white" opacity="0.3" />
    </svg>
  );
}

export function HeartToken({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 21s-8-5-8-11c0-3 2-5 4-5 1.5 0 3 1 4 3 1-2 2.5-3 4-3 2 0 4 2 4 5 0 6-8 11-8 11z" fill="currentColor" opacity="0.9" />
      <path d="M12 18s-5-3-5-7c0-2 1.5-3 2.5-3 .8 0 1.8.8 2.5 2 .7-1.2 1.7-2 2.5-2 1 0 2.5 1 2.5 3 0 4-5 7-5 7z" fill="white" opacity="0.25" />
    </svg>
  );
}

export function LightningToken({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M13 2L4 14h7l-2 8 9-12h-7l2-8z" fill="currentColor" opacity="0.85" />
      <path d="M11 8l-3 6h4l-1 4 5-8h-4l1-2z" fill="white" opacity="0.3" />
    </svg>
  );
}

export function SwordToken({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 2l1 8 3-3 2 2-4 4-2-2-3 3V2z" fill="currentColor" opacity="0.85" />
      <rect x="6" y="16" width="12" height="2" rx="1" fill="currentColor" opacity="0.7" />
      <rect x="10" y="18" width="4" height="4" rx="0.5" fill="currentColor" opacity="0.5" />
      <line x1="13" y1="4" x2="14" y2="10" stroke="white" strokeWidth="0.8" opacity="0.4" />
    </svg>
  );
}

export function ShieldToken({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 2L4 6v6c0 5 3.5 9 8 10 4.5-1 8-5 8-10V6l-8-4z" fill="currentColor" opacity="0.85" />
      <path d="M12 6l-3 2v4l3 2 3-2V8l-3-2z" fill="white" opacity="0.35" />
      <circle cx="12" cy="10" r="1.5" fill="white" opacity="0.5" />
    </svg>
  );
}

export function RocketToken({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 2c-2 4-3 7-3 10h6c0-3-1-6-3-10z" fill="currentColor" opacity="0.85" />
      <ellipse cx="12" cy="14" rx="2" ry="3" fill="currentColor" opacity="0.7" />
      <path d="M9 12l-3 4h3" fill="currentColor" opacity="0.5" />
      <path d="M15 12l3 4h-3" fill="currentColor" opacity="0.5" />
      <circle cx="12" cy="10" r="1.5" fill="white" opacity="0.5" />
      <path d="M10 18l2 4 2-4" fill="#fbbf24" opacity="0.7" />
    </svg>
  );
}

export function GhostToken({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 2C8 2 5 5 5 9v9l2-2 2 2 3-2 3 2 2-2 2 2V9c0-4-3-7-7-7z" fill="currentColor" opacity="0.8" />
      <circle cx="10" cy="9" r="2" fill="white" opacity="0.6" />
      <circle cx="14" cy="9" r="2" fill="white" opacity="0.6" />
      <circle cx="10" cy="9" r="1" fill="currentColor" opacity="0.8" />
      <circle cx="14" cy="9" r="1" fill="currentColor" opacity="0.8" />
      <path d="M10 13c1 1 3 1 4 0" stroke="white" strokeWidth="0.8" opacity="0.4" fill="none" />
    </svg>
  );
}

export function DiamondToken({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 2L3 9l9 13 9-13L12 2z" fill="currentColor" opacity="0.85" />
      <path d="M12 2l-3 7h6l-3-7z" fill="white" opacity="0.3" />
      <path d="M3 9h18" stroke="white" strokeWidth="0.8" opacity="0.3" />
      <path d="M12 9v13" stroke="white" strokeWidth="0.5" opacity="0.2" />
    </svg>
  );
}

export function SkullToken({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="10" r="7" fill="currentColor" opacity="0.85" />
      <circle cx="10" cy="9" r="2" fill="white" opacity="0.5" />
      <circle cx="14" cy="9" r="2" fill="white" opacity="0.5" />
      <path d="M10 15h1v2h-1zM13 15h1v2h-1zM12 14h0v3h0z" fill="white" opacity="0.4" />
      <rect x="8" y="17" width="2" height="4" rx="0.5" fill="currentColor" opacity="0.5" />
      <rect x="11" y="17" width="2" height="4" rx="0.5" fill="currentColor" opacity="0.5" />
      <rect x="14" y="17" width="2" height="4" rx="0.5" fill="currentColor" opacity="0.5" />
    </svg>
  );
}

export function AxeToken({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect x="11" y="4" width="2" height="16" rx="1" fill="currentColor" opacity="0.6" />
      <path d="M7 4c-2 0-4 2-4 5s2 4 4 5h4V4H7z" fill="currentColor" opacity="0.85" />
      <path d="M7 6c-1 0-2 1-2 3s1 2 2 3h2V6H7z" fill="white" opacity="0.25" />
    </svg>
  );
}

export function WolfToken({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M4 10l2-6 4 4 2-2 2 2 4-4 2 6v6c0 2-1 4-3 5l-2 1-3-2-3 2-2-1c-2-1-3-3-3-5v-6z" fill="currentColor" opacity="0.85" />
      <circle cx="9" cy="10" r="1.5" fill="white" opacity="0.6" />
      <circle cx="15" cy="10" r="1.5" fill="white" opacity="0.6" />
      <circle cx="12" cy="13" r="1" fill="white" opacity="0.4" />
    </svg>
  );
}

export const PREMIUM_TOKENS = [
  CarToken, DragonToken, TrainToken, CrownToken,
  TrophyToken, StarToken, HeartToken, LightningToken,
  SwordToken, ShieldToken, RocketToken, GhostToken,
  DiamondToken, SkullToken, AxeToken, WolfToken,
];

export const TOKEN_LIST = [
  { id: 0, name: 'Car', label: 'Car' },
  { id: 1, name: 'Dragon', label: 'Dragon' },
  { id: 2, name: 'Train', label: 'Train' },
  { id: 3, name: 'Crown', label: 'Crown' },
  { id: 4, name: 'Trophy', label: 'Trophy' },
  { id: 5, name: 'Star', label: 'Star' },
  { id: 6, name: 'Heart', label: 'Heart' },
  { id: 7, name: 'Lightning', label: 'Lightning' },
  { id: 8, name: 'Sword', label: 'Sword' },
  { id: 9, name: 'Shield', label: 'Shield' },
  { id: 10, name: 'Rocket', label: 'Rocket' },
  { id: 11, name: 'Ghost', label: 'Ghost' },
  { id: 12, name: 'Diamond', label: 'Diamond' },
  { id: 13, name: 'Skull', label: 'Skull' },
  { id: 14, name: 'Axe', label: 'Axe' },
  { id: 15, name: 'Wolf', label: 'Wolf' },
];
