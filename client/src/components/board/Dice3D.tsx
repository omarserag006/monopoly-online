/**
 * Dice3D.tsx  —  richup.io-style dice
 *
 * Props
 *   value1, value2  : final die values (1–6)
 *   rolling         : true while the reel animation runs
 *   settling        : true for ~600 ms after rolling ends (snap-in effect)
 *
 * No Three.js / Rapier / Canvas required.
 * Pure CSS keyframe animations injected once via a <style> tag.
 */

import React, { useEffect, useRef, useState } from 'react';

/* ─── inject CSS once ─────────────────────────────────────────── */
const CSS = `
@keyframes dice-shake {
  0%   { transform: translate(0,0)     rotate(0deg)   scale(1);   }
  10%  { transform: translate(-4px,2px) rotate(-8deg)  scale(1.05);}
  20%  { transform: translate(4px,-3px) rotate(10deg)  scale(1.08);}
  30%  { transform: translate(-3px,4px) rotate(-6deg)  scale(1.05);}
  40%  { transform: translate(5px,2px)  rotate(8deg)   scale(1.1); }
  50%  { transform: translate(-4px,-4px)rotate(-10deg) scale(1.08);}
  60%  { transform: translate(3px,5px)  rotate(6deg)   scale(1.05);}
  70%  { transform: translate(-5px,2px) rotate(-8deg)  scale(1.08);}
  80%  { transform: translate(4px,-3px) rotate(9deg)   scale(1.05);}
  90%  { transform: translate(-2px,4px) rotate(-5deg)  scale(1.03);}
  100% { transform: translate(0,0)      rotate(0deg)   scale(1);   }
}
@keyframes dice-land {
  0%   { transform: scale(1.18) translateY(-6px); opacity: 0.7; }
  50%  { transform: scale(0.93) translateY(3px);  opacity: 1;   }
  75%  { transform: scale(1.05) translateY(-2px); opacity: 1;   }
  100% { transform: scale(1)    translateY(0);    opacity: 1;   }
}
@keyframes dice-blur-reel {
  0%,100% { filter: blur(0px);   }
  30%     { filter: blur(1.5px); }
  60%     { filter: blur(2px);   }
}
.dice-rolling {
  animation: dice-shake 0.18s linear infinite,
             dice-blur-reel 0.18s linear infinite;
  will-change: transform, filter;
}
.dice-settling {
  animation: dice-land 0.38s cubic-bezier(0.22,1,0.36,1) forwards;
}
.dice-idle {
  transform: none;
  filter: none;
  transition: transform 0.15s ease;
}
`;

let cssInjected = false;
function injectCSS() {
  if (cssInjected || typeof document === 'undefined') return;
  const el = document.createElement('style');
  el.textContent = CSS;
  document.head.appendChild(el);
  cssInjected = true;
}

/* ─── pip layouts ─────────────────────────────────────────────── */
type PipPos = { top: string; left: string };

const PIP_LAYOUTS: Record<number, PipPos[]> = {
  1: [
    { top: '50%', left: '50%' },
  ],
  2: [
    { top: '28%', left: '72%' },
    { top: '72%', left: '28%' },
  ],
  3: [
    { top: '25%', left: '75%' },
    { top: '50%', left: '50%' },
    { top: '75%', left: '25%' },
  ],
  4: [
    { top: '28%', left: '28%' },
    { top: '28%', left: '72%' },
    { top: '72%', left: '28%' },
    { top: '72%', left: '72%' },
  ],
  5: [
    { top: '28%', left: '28%' },
    { top: '28%', left: '72%' },
    { top: '50%', left: '50%' },
    { top: '72%', left: '28%' },
    { top: '72%', left: '72%' },
  ],
  6: [
    { top: '24%', left: '28%' },
    { top: '24%', left: '72%' },
    { top: '50%', left: '28%' },
    { top: '50%', left: '72%' },
    { top: '76%', left: '28%' },
    { top: '76%', left: '72%' },
  ],
};

/* ─── single die face ─────────────────────────────────────────── */
interface DieFaceProps {
  value: number;   /* 1–6          */
  size?: number;   /* px, default 64 */
}

export function DieFace({ value, size = 64 }: DieFaceProps) {
  const v = Math.max(1, Math.min(6, value || 1));
  const pips = PIP_LAYOUTS[v] ?? [];
  const pipSize = Math.round(size * 0.148);  /* ~9.5px at 64px */
  const radius  = Math.round(size * 0.15);   /* rounded corners */

  return (
    <div
      style={{
        width:  size,
        height: size,
        position: 'relative',
        borderRadius: radius,
        background: 'linear-gradient(145deg, #ffffff 0%, #e8e8e8 100%)',
        boxShadow: [
          '0 2px 0 #bbb',           /* bottom ledge */
          '0 4px 12px rgba(0,0,0,0.45)',
          'inset 0 1px 0 rgba(255,255,255,0.9)',
          'inset 0 -1px 0 rgba(0,0,0,0.08)',
        ].join(', '),
        flexShrink: 0,
      }}
    >
      {pips.map((p, i) => (
        <div
          key={i}
          style={{
            position:  'absolute',
            width:     pipSize,
            height:    pipSize,
            borderRadius: '50%',
            background: '#1a1a2e',
            top:   p.top,
            left:  p.left,
            transform: 'translate(-50%, -50%)',
            boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.5), 0 1px 0 rgba(255,255,255,0.1)',
          }}
        />
      ))}
    </div>
  );
}

/* ─── animated die wrapper ────────────────────────────────────── */
interface AnimatedDieProps {
  value: number;
  rolling: boolean;
  settling: boolean;
  size?: number;
}

function AnimatedDie({ value, rolling, settling, size = 64 }: AnimatedDieProps) {
  // reel: random face shown during rolling
  const [reelValue, setReelValue] = useState(value || 1);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (rolling) {
      intervalRef.current = setInterval(() => {
        setReelValue(Math.floor(Math.random() * 6) + 1);
      }, 80);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setReelValue(value || 1);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [rolling, value]);

  const cls = rolling ? 'dice-rolling' : settling ? 'dice-settling' : 'dice-idle';

  return (
    <div className={cls} style={{ display: 'inline-block' }}>
      <DieFace value={rolling ? reelValue : (value || 1)} size={size} />
    </div>
  );
}

/* ─── total display ───────────────────────────────────────────── */
interface TotalBadgeProps {
  v1: number;
  v2: number;
  rolling: boolean;
}

function TotalBadge({ v1, v2, rolling }: TotalBadgeProps) {
  if (rolling || !v1 || !v2) return null;
  const total = v1 + v2;
  return (
    <div
      style={{
        position:   'absolute',
        bottom:     -22,
        left:       '50%',
        transform:  'translateX(-50%)',
        background: 'rgba(201,160,78,0.18)',
        border:     '1px solid rgba(201,160,78,0.45)',
        borderRadius: 20,
        padding:    '2px 10px',
        fontSize:   11,
        fontWeight: 700,
        color:      '#e8c56c',
        letterSpacing: 1,
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
      }}
    >
      {v1 === v2 ? `✦ ${total} — DOUBLES` : `Total: ${total}`}
    </div>
  );
}

/* ─── main export ─────────────────────────────────────────────── */
export interface Dice3DProps {
  value1:    number;
  value2:    number;
  rolling:   boolean;
  settling:  boolean;
  /** px size of each die, default 64 */
  dieSize?:  number;
}

export default function Dice3D({ value1, value2, rolling, settling, dieSize = 64 }: Dice3DProps) {
  injectCSS();

  const gap    = Math.round(dieSize * 0.25);
  const padX   = Math.round(dieSize * 0.5);
  const padY   = Math.round(dieSize * 0.38);
  const height = dieSize + padY * 2 + 28; /* extra for total badge */

  return (
    <div
      style={{
        width:          '100%',
        height:         height,
        display:        'flex',
        alignItems:     'center',
        justifyContent: 'center',
        borderRadius:   16,
        position:       'relative',
        background:     'radial-gradient(ellipse at 50% 80%, rgba(26,16,8,0.92) 0%, rgba(10,10,26,0.97) 100%)',
        boxShadow:      'inset 0 2px 20px rgba(0,0,0,0.5), 0 4px 20px rgba(0,0,0,0.3)',
        border:         '1px solid rgba(201,160,78,0.15)',
        overflow:       'visible',
        paddingLeft:    padX,
        paddingRight:   padX,
        paddingTop:     padY,
        paddingBottom:  padY,
        boxSizing:      'border-box',
      }}
    >
      {/* subtle felt texture lines */}
      <div style={{
        position: 'absolute', inset: 0, borderRadius: 16, pointerEvents: 'none',
        background: 'repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(255,255,255,0.012) 3px, rgba(255,255,255,0.012) 4px)',
      }} />

      <div style={{ display: 'flex', alignItems: 'center', gap, position: 'relative' }}>
        <AnimatedDie value={value1} rolling={rolling} settling={settling} size={dieSize} />
        <AnimatedDie value={value2} rolling={rolling} settling={settling} size={dieSize} />
        <TotalBadge v1={value1} v2={value2} rolling={rolling} />
      </div>
    </div>
  );
}
