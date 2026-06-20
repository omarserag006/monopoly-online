/**
 * useDiceRoll.ts
 *
 * Handles all dice animation state so GameBoard stays clean.
 *
 * Usage
 * ─────
 *   const { dice1, dice2, rolling, settling, triggerRoll } = useDiceRoll();
 *
 *   // In your socket 'game-events' handler, on e.type === 'dice-roll':
 *   triggerRoll(e.die1, e.die2);
 *
 *   // Pass directly to Dice3D:
 *   <Dice3D value1={dice1} value2={dice2} rolling={rolling} settling={settling} />
 *
 * Notes
 * ─────
 * • triggerRoll() drives everything — do NOT also call setRolling externally.
 * • The hook manages its own reel interval; Dice3D does NOT need one.
 * • settling lasts 400 ms after rolling ends (matches the CSS land animation).
 */

import { useCallback, useRef, useState } from 'react';
import { unstable_batchedUpdates } from 'react-dom';

export interface UseDiceRollReturn {
  dice1:      number;
  dice2:      number;
  rolling:    boolean;
  settling:   boolean;
  /** Call this when the server sends the final die values */
  triggerRoll: (final1: number, final2: number) => void;
}

const REEL_INTERVAL_MS  = 80;   /* ms between random face flips   */
const REEL_TICKS        = 12;   /* how many random flips to show   */
const SETTLE_DURATION_MS = 400; /* how long settling state lasts   */

export function useDiceRoll(): UseDiceRollReturn {
  const [dice1,    setDice1]    = useState(1);
  const [dice2,    setDice2]    = useState(1);
  const [rolling,  setRolling]  = useState(false);
  const [settling, setSettling] = useState(false);

  const reelRef    = useRef<ReturnType<typeof setInterval>  | null>(null);
  const settleRef  = useRef<ReturnType<typeof setTimeout>   | null>(null);

  const clearTimers = () => {
    if (reelRef.current)   { clearInterval(reelRef.current);  reelRef.current   = null; }
    if (settleRef.current) { clearTimeout(settleRef.current); settleRef.current = null; }
  };

  const triggerRoll = useCallback((final1: number, final2: number) => {
    clearTimers();

    /* kick off rolling */
    unstable_batchedUpdates(() => {
      setDice1(0);
      setDice2(0);
      setRolling(true);
      setSettling(false);
    });

    let ticks = 0;
    reelRef.current = setInterval(() => {
      ticks++;
      if (ticks < REEL_TICKS) {
        /* random faces during reel — Dice3D handles its own internal reel
           so we just keep rolling=true; these sets are optional visual hints */
        setDice1(Math.floor(Math.random() * 6) + 1);
        setDice2(Math.floor(Math.random() * 6) + 1);
      } else {
        clearInterval(reelRef.current!);
        reelRef.current = null;

        /* land on final values atomically */
        unstable_batchedUpdates(() => {
          setDice1(final1);
          setDice2(final2);
          setRolling(false);
          setSettling(true);
        });

        /* clear settling flag after animation finishes */
        settleRef.current = setTimeout(() => {
          setSettling(false);
          settleRef.current = null;
        }, SETTLE_DURATION_MS);
      }
    }, REEL_INTERVAL_MS);
  }, []);

  return { dice1, dice2, rolling, settling, triggerRoll };
}
