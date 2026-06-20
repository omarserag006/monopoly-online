import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Dice5, Home, Building2, Banknote, ChevronRight, Crown,
  Volume2, VolumeX, MessageCircle, Users, Send, Award,
  Sparkles, Zap, Lock, ArrowLeftRight, Shield,
  Loader2, BookOpen
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { getSocket } from '../../utils/socket';
import { GameState, GameEvent, ChatMessage } from '../../types/game';
import { getCountryCode } from '../../utils/flags';
import { PREMIUM_TOKENS } from './tokens';
import Dice3D from './Dice3D';
import { useDiceRoll } from '../../hooks/useDiceRoll';
import TradeModal, { IncomingTradePanel, type IncomingTrade } from '../game/TradeModal';

/* ── Egypt-themed tile icons ── */
function ChanceIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className || 'w-3 h-3 sm:w-3.5 sm:h-3.5 text-purple-300'}>
      <rect x="3" y="2" width="10" height="12" rx="1" stroke="currentColor" strokeWidth="1.2" fill="currentColor" opacity="0.2" />
      <line x1="5.5" y1="5" x2="10.5" y2="5" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" />
      <line x1="5.5" y1="7.5" x2="10.5" y2="7.5" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" />
      <line x1="5.5" y1="10" x2="8.5" y2="10" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" />
    </svg>
  );
}
function AirportIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className || 'w-3 h-3 sm:w-3.5 sm:h-3.5 text-cyan-300'}>
      <path d="M8 2L5 7H7.5L7 14H9L8.5 7H11L8 2Z" fill="currentColor" opacity="0.7" />
      <line x1="2" y1="14" x2="14" y2="14" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" opacity="0.4" />
    </svg>
  );
}
function GavelIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className || 'w-3 h-3 sm:w-3.5 sm:h-3.5 text-rose-300'}>
      <rect x="6" y="2" width="4" height="3" rx="0.5" fill="currentColor" opacity="0.8" />
      <rect x="7.2" y="5" width="1.6" height="7" rx="0.5" fill="currentColor" opacity="0.6" />
      <rect x="5" y="11" width="6" height="1.5" rx="0.5" fill="currentColor" opacity="0.4" />
      <line x1="3" y1="14" x2="13" y2="14" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity="0.5" />
    </svg>
  );
}

/* ── Sound helper ── */
let audioCtx: AudioContext | null = null;
function getAudioCtx() {
  if (!audioCtx) audioCtx = new AudioContext();
  return audioCtx;
}
function playDiceSound() {
  try {
    const ctx = getAudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.15);
  } catch {}
}

const PLAYER_ICONS = PREMIUM_TOKENS;

const SKINS: Record<string, any> = {
  'royal-egypt': { name: 'Royal Egypt', bg: 'from-[#0a0a1a] via-[#0f0a1f] to-[#050510]', card: 'bg-[#1a0f2e]/60 border-[#c9a04e]/20 backdrop-blur-xl', accent: 'gold', highlight: 'from-[#c9a04e] to-[#e8c56c]' },
  'pharaoh-gold': { name: 'Pharaoh Gold', bg: 'from-[#0d0a02] via-[#1a1208] to-[#0a0800]', card: 'bg-[#2a1a0a]/60 border-[#ffd700]/20 backdrop-blur-xl', accent: 'amber', highlight: 'from-amber-500 to-yellow-500' },
  'neon-cairo': { name: 'Neon Cairo', bg: 'from-slate-950 via-purple-950 to-cyan-950', card: 'bg-slate-900/40 border-cyan-700/30 backdrop-blur-xl', accent: 'cyan', highlight: 'from-cyan-500 to-purple-500' },
  'midnight-sapphire': { name: 'Midnight Sapphire', bg: 'from-blue-950 via-indigo-950 to-slate-950', card: 'bg-blue-900/40 border-blue-700/40 backdrop-blur-xl', accent: 'blue', highlight: 'from-blue-500 to-indigo-500' },
};

function getTileGridPos(pos: number, N: number): { row: number; col: number } {
  if (pos <= N - 1) return { row: N - 1, col: pos };
  if (pos <= 2 * N - 3) { const idx = pos - (N - 1); return { row: N - 1 - idx, col: N - 1 }; }
  if (pos <= 3 * N - 3) { const idx = pos - (2 * N - 2); return { row: 0, col: N - 1 - idx }; }
  const idx = pos - (3 * N - 2); return { row: 1 + idx, col: 0 };
}

function computePath(from: number, to: number, totalSpaces: number): number[] {
  const path: number[] = [];
  let current = from;
  while (current !== to) {
    current = (current + 1) % totalSpaces;
    path.push(current);
  }
  return path;
}

export default function GameBoard() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { user, gameState, setGameState, gameLog, setLog, skin, setSkin, soundEnabled, toggleSound } = useGameStore();
  const { dice1, dice2, rolling, settling, triggerRoll } = useDiceRoll();
  const [showLog, setShowLog] = useState(false);
  const [selectedProp, setSelectedProp] = useState<number | null>(null);
  const [chatMsg, setChatMsg] = useState('');
  const [chatMsgs, setChatMsgs] = useState<ChatMessage[]>([]);
  const [showSkinPicker, setShowSkinPicker] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [showMobileChat, setShowMobileChat] = useState(false);
  const [showMobilePanel, setShowMobilePanel] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; text: string; type: string }[]>([]);
  const [buyPrompt, setBuyPrompt] = useState<{ spaceId: number; price: number; name: string; canAfford: boolean } | null>(null);
  const [cardSelectionActive, setCardSelectionActive] = useState(false);
  const [cardSelectionSpaceType, setCardSelectionSpaceType] = useState<'hazak' | 'mohakim' | 'hazak-mohakim' | null>(null);
  const [cardSelectionPlayerId, setCardSelectionPlayerId] = useState<string | null>(null);
  const [pulledDecks, setPulledDecks] = useState<Set<string>>(new Set());
  const [freeMoveActive, setFreeMoveActive] = useState(false);
  const [choosePlayerMode, setChoosePlayerMode] = useState<{ choiceType: string; amount?: number; targetPlayerId?: string } | null>(null);

  const toastIdRef = useRef(0);
  const prevPositionsRef = useRef<Record<string, number>>({});
  const pendingLogRef = useRef<any[] | null>(null);
  const pendingEventsRef = useRef<GameEvent[] | null>(null);
  const pendingCardSelectionRef = useRef<{ active: boolean; spaceType: 'hazak' | 'mohakim' | 'hazak-mohakim' | null; playerId?: string } | null>(null);
  const animLockRef = useRef(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animatingTokens, setAnimatingTokens] = useState<Record<string, { from: number; to: number; steps: number[]; currentStep: number }>>({});
  const [auctionState, setAuctionState] = useState<{ spaceId: number; currentBid: number; leaderId: string | null; bidders: string[]; allBids: Record<string, number>; timeLeft: number } | null>(null);
  const [showTrade, setShowTrade] = useState(false);
  const [incomingTrade, setIncomingTrade] = useState<IncomingTrade | null>(null);
  const [cardPopup, setCardPopup] = useState<{ title: string; titleEn: string; desc: string; descAr: string; type: 'hazak' | 'mohakim'; amount?: number } | null>(null);
  const [dualCardPopup, setDualCardPopup] = useState<{
    hazak: { title: string; titleEn: string; desc: string; descAr: string; amount: number };
    mohakim: { title: string; titleEn: string; desc: string; descAr: string; amount: number };
  } | null>(null);
  const [highlightedTile, setHighlightedTile] = useState<number | null>(null);

  const boardRef = useRef<HTMLDivElement>(null);
  const tilePositionsRef = useRef<Record<number, { x: number; y: number }>>({});
  const [tilePositions, setTilePositions] = useState<Record<number, { x: number; y: number }>>({});
  const tokenStepTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const pendingAfterMoveRef = useRef<(() => void)[]>([]);

  const N = gameState?.boardSize || 11;
  const currentTheme = SKINS[skin] || SKINS['royal-egypt'];
  const cornerFactor = 2.5;

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 1024);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  /* ── Measure tile positions for token overlay ── */
  const measureTilePositions = useCallback(() => {
    if (!boardRef.current) return;
    const boardRect = boardRef.current.getBoundingClientRect();
    const positions: Record<number, { x: number; y: number }> = {};
    boardRef.current.querySelectorAll('[data-pos]').forEach(el => {
      const pos = parseInt(el.getAttribute('data-pos') || '-1');
      if (pos >= 0) {
        const rect = el.getBoundingClientRect();
        positions[pos] = {
          x: rect.left + rect.width / 2 - boardRect.left,
          y: rect.top + rect.height / 2 - boardRect.top,
        };
      }
    });
    tilePositionsRef.current = positions;
    setTilePositions(positions);
  }, []);

  useEffect(() => {
    measureTilePositions();
    const onResize = () => measureTilePositions();
    window.addEventListener('resize', onResize);
    const observer = new ResizeObserver(onResize);
    if (boardRef.current) observer.observe(boardRef.current);
    return () => { window.removeEventListener('resize', onResize); observer.disconnect(); };
  }, [gameState?.spaces, gameState?.boardSize, measureTilePositions]);

  useEffect(() => {
    if (!user || !code) return;
    const socket = getSocket();
    const onReconnect = () => {
      const s = getSocket();
      s.emit('join-lobby', { userId: user?.id, username: user?.username });
      s.emit('reconnect-game');
    };
    socket.on('connect', onReconnect);
    socket.on('game-state', (s: GameState) => {
      setGameState(s);
      if (s.phase !== 'free-move') setFreeMoveActive(false);
      if (s.phase !== 'choose-player' && s.phase !== 'choose-property') setChoosePlayerMode(null);
      setTimeout(measureTilePositions, 50);
    });
    socket.on('game-log', (l: any[]) => {
      const evts = pendingEventsRef.current;
      if (evts && evts.some((e: any) => e.type === 'dice-roll')) {
        pendingLogRef.current = l;
      } else {
        setLog(l);
      }
    });
    socket.on('game-events', (evts: GameEvent[]) => {
      pendingEventsRef.current = evts;
      let movingPlayerId: string | undefined;
      evts.forEach(e => {
        const gs = useGameStore.getState().gameState;
        if (e.type === 'dice-roll') {
          triggerRoll(e.die1, e.die2);
          if (useGameStore.getState().soundEnabled) playDiceSound();
          if (e.newPosition !== undefined) {
            const player = gs?.players.find(p => p.id === e.playerId);
            if (player) {
              movingPlayerId = player.id;
              const prevPos = (e as any).fromPosition ?? prevPositionsRef.current[player.id] ?? player.position;
              if (prevPos !== e.newPosition) {
                const totalSpaces = (gs?.boardSize || 11) * 4 - 4;
                const steps = computePath(prevPos, e.newPosition, totalSpaces);
                const STEP_MS = 300;
                setAnimatingTokens(prev => ({ ...prev, [player.id]: { from: prevPos, to: e.newPosition, steps, currentStep: -1 } }));
                animLockRef.current = true;
                setIsAnimating(true);
                const animStartDelay = 80 * 12 + 400 + 700;
                setTimeout(() => {
                  setHighlightedTile(null);
                  tokenStepTimers.current.forEach(t => clearTimeout(t));
                  const timers: ReturnType<typeof setTimeout>[] = [];
                  steps.forEach((stepPos, idx) => {
                    const timer = setTimeout(() => {
                      setAnimatingTokens(prev => {
                        const existing = prev[player.id];
                        if (!existing) return prev;
                        return { ...prev, [player.id]: { ...existing, currentStep: idx } };
                      });
                      setHighlightedTile(stepPos);
                      if (idx === steps.length - 1) {
                        setTimeout(() => setHighlightedTile(null), 1200);
                        prevPositionsRef.current[player.id] = e.newPosition;
                        setTimeout(() => {
                          setAnimatingTokens(prev => {
                            const { [player.id]: _, ...rest } = prev;
                            return rest;
                          });
                          if (pendingLogRef.current) {
                            setLog(pendingLogRef.current);
                            pendingLogRef.current = null;
                          }
                          animLockRef.current = false;
                          setIsAnimating(false);
                          if (pendingCardSelectionRef.current) {
                            setCardSelectionActive(pendingCardSelectionRef.current.active);
                            setCardSelectionSpaceType(pendingCardSelectionRef.current.spaceType);
                            setCardSelectionPlayerId(pendingCardSelectionRef.current.playerId || null);
                            setPulledDecks(new Set());
                            pendingCardSelectionRef.current = null;
                          }
                        }, 50);
                      }
                    }, (idx + 1) * STEP_MS);
                    timers.push(timer);
                  });
                  tokenStepTimers.current = timers;
                }, animStartDelay);
              } else {
                setTimeout(() => {
                  setHighlightedTile(e.newPosition);
                  setTimeout(() => setHighlightedTile(null), 1200);
                }, 1000);
              }
            }
          }
        }
        if (e.type === 'rent-paid') { const fn = () => { const tid = ++toastIdRef.current; setToasts(prev => [...prev.slice(-4), { id: tid, text: `Paid $${e.amount} rent to ${gs?.players.find(p => p.id === e.toPlayerId)?.username || ''}`, type: 'rent' }]); setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 3000); }; if (movingPlayerId) { pendingAfterMoveRef.current.push(fn); } else { fn(); } }
        if (e.type === 'pass-go') { const fn = () => { const tid = ++toastIdRef.current; setToasts(prev => [...prev.slice(-4), { id: tid, text: `Passed GO +$${e.amount}`, type: 'bonus' }]); setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 3000); }; if (movingPlayerId) { pendingAfterMoveRef.current.push(fn); } else { fn(); } }
        if (e.type === 'land-go') { const fn = () => { const tid = ++toastIdRef.current; setToasts(prev => [...prev.slice(-4), { id: tid, text: `Landed on GO +$${e.amount}!`, type: 'bonus' }]); setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 4000); }; if (movingPlayerId) { pendingAfterMoveRef.current.push(fn); } else { fn(); } }
        if (e.type === 'free-parking-skip') { const fn = () => { const tid = ++toastIdRef.current; setToasts(prev => [...prev.slice(-4), { id: tid, text: `Resting at Free Parking - skips next turn`, type: 'jail' }]); setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 4000); }; if (movingPlayerId) { pendingAfterMoveRef.current.push(fn); } else { fn(); } }
        if (e.type === 'turn-skip') { const tid = ++toastIdRef.current; setToasts(prev => [...prev.slice(-4), { id: tid, text: `${gs?.players.find(p => p.id === e.playerId)?.username || ''} skips turn (Free Parking)`, type: 'jail' }]); setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 4000); }
        if (e.type === 'property-bought') { const tid = ++toastIdRef.current; setToasts(prev => [...prev.slice(-4), { id: tid, text: `Bought for $${e.price}`, type: 'buy' }]); setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 3000); }
        if (e.type === 'house-sold') { const tid = ++toastIdRef.current; setToasts(prev => [...prev.slice(-4), { id: tid, text: `Sold house for $${e.value}`, type: 'buy' }]); setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 3000); }
        if (e.type === 'bankruptcy') { const tid = ++toastIdRef.current; setToasts(prev => [...prev.slice(-4), { id: tid, text: `${gs?.players.find(p => p.id === e.playerId)?.username || ''} went BANKRUPT!`, type: 'error' }]); setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 5000); }
        if (e.type === 'player-joined') { const tid = ++toastIdRef.current; setToasts(prev => [...prev.slice(-4), { id: tid, text: `${e.username} joined the game!`, type: 'buy' }]); setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 4000); }
        if (e.type === 'buy-decision' && gs?.players.find(p => p.id === e.playerId)?.userId === user?.id) {
          const showBuyPrompt = () => {
            const space = gs?.spaces.find(s => s.id === e.spaceId);
            setHighlightedTile(e.spaceId);
            setBuyPrompt({ spaceId: e.spaceId, price: e.price, name: space?.name || 'Property', canAfford: e.canAfford !== false });
          };
          if (movingPlayerId === e.playerId) {
            pendingAfterMoveRef.current.push(showBuyPrompt);
          } else {
            showBuyPrompt();
          }
        }
        if (e.type === 'sent-to-jail') { const tid = ++toastIdRef.current; setToasts(prev => [...prev.slice(-4), { id: tid, text: 'Sent to Jail!', type: 'jail' }]); setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 3000); }
        if (e.type === 'free-move') {
          if (e.playerId === myPlayer?.id) {
            setFreeMoveActive(true);
            const tid = ++toastIdRef.current;
            setToasts(prev => [...prev.slice(-4), { id: tid, text: 'Pick any space on the board to move to!', type: 'hazak' }]);
            setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 5000);
          }
        }
        if (e.type === 'choose-player') {
          if (e.playerId === myPlayer?.id) {
            setChoosePlayerMode({ choiceType: e.choiceType, amount: e.amount, targetPlayerId: undefined });
          }
        }
        if (e.type === 'choose-property') {
          if (e.playerId === myPlayer?.id) {
            setChoosePlayerMode({ choiceType: 'property-give', targetPlayerId: e.targetPlayerId });
          }
        }
        if (e.type === 'player-pay-choice' || e.type === 'property-give-choice') {
          setChoosePlayerMode(null);
        }
        if (e.type === 'card-selection') {
          if (animLockRef.current) {
            pendingCardSelectionRef.current = { active: true, spaceType: e.spaceType, playerId: e.playerId };
          } else {
            setCardSelectionActive(true);
            setCardSelectionSpaceType(e.spaceType);
            setCardSelectionPlayerId(e.playerId || null);
            setPulledDecks(new Set());
          }
        }
        if (e.type === 'hazak') {
          if (e.phase !== 'card-selection') { setCardSelectionActive(false); setCardSelectionSpaceType(null); setCardSelectionPlayerId(null); setPulledDecks(new Set()); }
          const tid = ++toastIdRef.current;
          setToasts(prev => [...prev.slice(-4), { id: tid, text: e.title || 'حظك', type: 'hazak' }]);
          setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 4000);
          const amount = e.result?.moneyChange || 0;
          setCardPopup({ title: e.title || 'حظك', titleEn: e.titleEn || '', desc: e.text || '', descAr: e.textAr || '', type: 'hazak', amount });
          setTimeout(() => setCardPopup(null), 5000);
        }
        if (e.type === 'mohakim') {
          if (e.phase !== 'card-selection') { setCardSelectionActive(false); setCardSelectionSpaceType(null); setCardSelectionPlayerId(null); setPulledDecks(new Set()); }
          const tid = ++toastIdRef.current;
          setToasts(prev => [...prev.slice(-4), { id: tid, text: e.title || 'محاكمة', type: 'mohakim' }]);
          setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 4000);
          const amount = e.result?.moneyChange || 0;
          setCardPopup({ title: e.title || 'محاكمة', titleEn: e.titleEn || '', desc: e.text || '', descAr: e.textAr || '', type: 'mohakim', amount });
          setTimeout(() => setCardPopup(null), 5000);
        }
        if (e.type === 'hazak-mohakim') {
          setCardSelectionActive(false);
          setCardSelectionSpaceType(null);
          setCardSelectionPlayerId(null);
          setPulledDecks(new Set());
          const tid = ++toastIdRef.current;
          setToasts(prev => [...prev.slice(-4), { id: tid, text: 'حظك + محاكمة!', type: 'hazak-mohakim' }]);
          setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 4000);
          setDualCardPopup({
            hazak: { title: e.hazak?.title || 'حظك', titleEn: e.hazak?.titleEn || '', desc: e.hazak?.text || '', descAr: e.hazak?.textAr || '', amount: e.hazak?.result?.moneyChange || 0 },
            mohakim: { title: e.mohakim?.title || 'محاكمة', titleEn: e.mohakim?.titleEn || '', desc: e.mohakim?.text || '', descAr: e.mohakim?.textAr || '', amount: e.mohakim?.result?.moneyChange || 0 },
          });
          setTimeout(() => setDualCardPopup(null), 8000);
        }
        if (e.type === 'auction-start') { setAuctionState({ spaceId: e.spaceId, currentBid: e.currentBid || 1, leaderId: null, bidders: e.bidders || [], allBids: {}, timeLeft: e.timeLeft || 4 }); }
        if (e.type === 'auction-tick') { setAuctionState(prev => prev ? { ...prev, timeLeft: e.timeLeft } : null); }
        if (e.type === 'auction-bid') { setAuctionState(prev => prev ? { ...prev, currentBid: e.amount, leaderId: e.leaderId, allBids: e.allBids || prev.allBids } : null); const tid = ++toastIdRef.current; setToasts(prev => [...prev.slice(-4), { id: tid, text: `${gs?.players.find(p => p.id === e.playerId)?.username || ''} bids $${e.amount}`, type: 'bid' }]); setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 3000); }
        if (e.type === 'auction-pass') { setAuctionState(prev => prev ? { ...prev, leaderId: e.leaderId, allBids: e.allBids || prev.allBids, bidders: e.bidders || prev.bidders } : null); }
        if (e.type === 'auction-won') { setAuctionState(null); const tid = ++toastIdRef.current; setToasts(prev => [...prev.slice(-4), { id: tid, text: `${gs?.players.find(p => p.id === e.playerId)?.username || ''} won auction $${e.amount}!`, type: 'buy' }]); setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 4000); }
        if (e.type === 'auction-ended') { setAuctionState(null); }
        if (e.type === 'trade-incoming') {
          setIncomingTrade({
            tradeId: e.tradeId,
            fromPlayerId: e.fromPlayerId,
            fromUsername: e.fromUsername,
            offeredMoney: e.offeredMoney,
            requestedMoney: e.requestedMoney,
            offeredProps: e.offeredProps,
            requestedProps: e.requestedProps,
          });
        }
        if (e.type === 'trade-cancelled') { setIncomingTrade(null); }
        if (e.type === 'trade-result') {
          setIncomingTrade(null);
          const tid = ++toastIdRef.current;
          const msg = e.accepted
            ? `Trade with ${e.otherUsername} completed!`
            : `${e.otherUsername} declined the trade.`;
          setToasts(prev => [...prev.slice(-4), { id: tid, text: msg, type: e.accepted ? 'buy' : 'error' }]);
          setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 4000);
        }
      });
      if (movingPlayerId && pendingAfterMoveRef.current.length > 0) {
        const safetyTimer = setTimeout(() => {
          if (pendingAfterMoveRef.current.length > 0) {
            const pending = pendingAfterMoveRef.current.slice();
            pendingAfterMoveRef.current = [];
            pending.forEach(fn => fn());
          }
        }, 15000);
        tokenStepTimers.current.push(safetyTimer);
      }
    });
    socket.on('game-over', () => { /* game-state already sent by emitGameState */ });
    socket.on('chat', (m: ChatMessage) => setChatMsgs(prev => [...prev, m].slice(-50)));
    socket.on('error', (msg: string) => {
      useGameStore.getState().addLog({ message: `Error: ${msg}`, type: 'error', turn: useGameStore.getState().gameState?.round || 0 });
      const tid = ++toastIdRef.current;
      setToasts(prev => [...prev.slice(-4), { id: tid, text: msg, type: 'error' }]);
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tid)), 4000);
    });
    return () => {
      socket.off('connect', onReconnect); socket.off('game-state'); socket.off('game-log'); socket.off('game-events');
      socket.off('game-over'); socket.off('chat'); socket.off('error');
      tokenStepTimers.current.forEach(t => clearTimeout(t));
    };
  }, [user, code]);

  const prevAnimCount = useRef(0);
  useEffect(() => {
    if (!gameState) return;
    gameState.players.forEach(p => {
      const anim = animatingTokens[p.id];
      if (!anim) {
        prevPositionsRef.current[p.id] = p.position;
      }
    });
    const currentCount = Object.keys(animatingTokens).length;
    if (prevAnimCount.current > 0 && currentCount === 0) {
      const pending = pendingAfterMoveRef.current.slice();
      pendingAfterMoveRef.current = [];
      pending.forEach(fn => fn());
    }
    prevAnimCount.current = currentCount;
  }, [gameState, animatingTokens]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatMsgs]);

  const currentPlayerId = gameState?.turnOrder?.[gameState?.currentTurn ?? 0];
  const currentPlayer = gameState?.players.find(p => p.id === currentPlayerId);
  const isMyTurn = currentPlayer?.userId === user?.id;
  const myPlayer = gameState?.players.find(p => p.userId === user?.id);
  const isSpectator = !myPlayer && gameState?.started && !gameState?.finished;

  function handleRoll() { if (!isMyTurn || rolling || gameState?.phase !== 'roll' || animLockRef.current || isAnimating) return; setCardSelectionActive(false); setCardSelectionSpaceType(null); setCardSelectionPlayerId(null); setPulledDecks(new Set()); getSocket().emit('roll-dice'); }
  function handleBuy(sid: number) { getSocket().emit('buy-property', { spaceId: sid }); }
  function handleEndTurn() { getSocket().emit('end-turn'); }
  function handleBuild(sid: number) { getSocket().emit('build-house', { spaceId: sid }); }
  function handlePullCard(deckType: 'hazak' | 'mohakim') { setPulledDecks(prev => new Set(prev).add(deckType)); getSocket().emit('pull-card', { deckType }); }
  function handleMortgage(sid: number) { getSocket().emit('mortgage', { spaceId: sid }); }
  function handleAuctionBid(amount: number) { if (auctionState && amount > auctionState.currentBid) { getSocket().emit('auction-bid', { spaceId: auctionState.spaceId, amount }); } }
  function handleAuctionPass() { if (auctionState) { getSocket().emit('auction-pass', { spaceId: auctionState.spaceId }); } }
  function sendChat() { if (!chatMsg.trim()) return; getSocket().emit('chat-message', { message: chatMsg }); setChatMsg(''); }

  const getProp = (sid: number) => gameState?.properties.find(p => p.spaceId === sid);
  const getOwner = (sid: number) => { const p = getProp(sid); return p?.ownerId ? gameState?.players.find(pl => pl.id === p.ownerId) : null; };

  const buildableProps = myPlayer?.properties.filter(pid => {
    const p = getProp(pid.spaceId); return p && !p.mortgaged && p.houses < 4;
  }) || [];

  if (!gameState) {
    return (
      <div className="h-screen bg-gradient-to-br from-[#0a0a1a] via-[#0f0a1f] to-[#050510] overflow-hidden flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#c9a04e] animate-spin mb-4" />
        <p className="text-[#c9a04e]/60 text-sm font-medium">Awakening the Pharaohs...</p>
      </div>
    );
  }

  function renderTile(pos: number) {
    const grid = getTileGridPos(pos, N);
    const isCornerPos = pos === 0 || pos === N - 1 || pos === 2 * (N - 1) || pos === 3 * (N - 1);
    const space = gameState?.spaces.find(s => s.id === pos);
    const prop = getProp(pos);
    const owner = getOwner(pos);
    const isActiveProp = prop && (space?.type === 'property' || space?.type === 'station' || space?.type === 'utility');
    const isBuyDecisionTarget = buyPrompt?.spaceId === pos;
    const isOwned = !!owner;
    const isHighlighted = highlightedTile === pos;
    const animatingPlayerOnTile = Object.entries(animatingTokens).find(([_, anim]) => {
      if (anim.currentStep < 0) return false;
      return anim.steps[anim.currentStep] === pos;
    });

    return (
        <motion.div
        key={pos}
        data-pos={pos}
        whileHover={{ scale: 1.05, zIndex: 10 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        onClick={() => {
          if (freeMoveActive && gameState?.phase === 'free-move') {
            const socket = getSocket();
            socket.emit('pick-space', { spaceId: pos });
            setFreeMoveActive(false);
          } else {
            setSelectedProp(pos === selectedProp ? null : pos);
          }
        }}
        style={{ gridRow: grid.row + 1, gridColumn: grid.col + 1 }}
            className={`
            relative rounded-xl cursor-pointer transition-all select-none
            ${freeMoveActive && gameState?.phase === 'free-move' ? 'ring-2 ring-amber-400/70 hover:ring-amber-300 hover:bg-amber-400/20 !cursor-crosshair' : ''}
            ${isCornerPos
              ? 'bg-gradient-to-br from-[#c9a04e]/20 via-[#c9a04e]/8 to-transparent border-[#c9a04e]/40 shadow-lg shadow-black/30'
              : isActiveProp
                ? isOwned
                  ? 'bg-gradient-to-b from-gray-700/80 to-gray-900/90 border-[#c9a04e]/40 shadow-lg shadow-black/30 shadow-[#c9a04e]/10'
                  : 'bg-gradient-to-b from-gray-700/50 to-gray-900/60 border-gray-600/40 shadow-md shadow-black/20'
                : 'bg-white/[0.06] border-white/[0.08]'
            }
            hover:bg-white/[0.18] hover:scale-[1.04] hover:shadow-xl hover:shadow-black/40 flex flex-col overflow-hidden border
            ${isHighlighted ? '!border-[#c9a04e] !shadow-2xl !shadow-[#c9a04e]/50 ring-2 ring-[#c9a04e]/70' : ''}
            ${isBuyDecisionTarget ? 'border-2 border-emerald-400 shadow-xl shadow-emerald-400/30' : ''}
          `}
      >
          {isActiveProp && prop && (
            <>
              <div className="absolute top-0 left-0 right-0 h-[6px]" style={{
                background: space?.color || '#666',
                boxShadow: space?.color ? `0 0 16px ${space.color}88, inset 0 1px 0 rgba(255,255,255,0.15)` : 'none',
              }} />
            <div className="absolute top-1 right-1 z-10">
              {(() => {
                const cc = getCountryCode(space?.name || '', gameState?.mapId || 'egypt');
                return cc ? <span className="text-[7px] font-bold text-[#c9a04e]/90 bg-[#c9a04e]/20 px-[3px] py-[1px] rounded-sm">{cc}</span> : null;
              })()}
            </div>
            <div className="flex-1 flex flex-col items-center justify-center px-1 pt-3 pb-2 gap-0.5">
              <span className="text-[9px] sm:text-[10px] font-black text-white/95 text-center leading-tight w-full px-0.5 tracking-tight drop-shadow whitespace-normal break-words">
                {space?.name || ''}
              </span>
              {space?.price && (
                <span className="text-[9px] sm:text-[10px] text-[#c9a04e] font-bold tracking-wide drop-shadow">
                  ${space.price.toLocaleString()}
                </span>
              )}
              {prop.houses > 0 && (
                <div className="flex items-center gap-[3px] mt-1">
                  {Array.from({ length: Math.min(prop.houses, 3) }).map((_, hi) => (
                    <div key={hi} className="w-[7px] h-[7px] rounded-sm bg-emerald-400 shadow-sm shadow-emerald-400/60" />
                  ))}
                  {prop.houses === 4 && (
                    <div className="w-[9px] h-[9px] rounded-sm bg-gradient-to-br from-red-400 to-red-600 shadow-md shadow-red-400/60 flex items-center justify-center border border-red-300">
                      <div className="w-[3px] h-[3px] bg-white rounded-[1px]" />
                    </div>
                  )}
                </div>
              )}
              {prop?.mortgaged && <span className="text-[6px] text-red-400 font-bold mt-0.5">MORTGAGED</span>}
            </div>
            {isOwned && owner && (
              <>
                <div className="absolute left-1 bottom-[10px] z-10">
                  {prop.houses === 4 ? (
                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center" style={{ background: `linear-gradient(135deg, #ef4444, #dc2626)`, boxShadow: `0 0 8px #ef444466, 0 0 16px #ef444433`, border: '1.5px solid rgba(255,255,255,0.5)' }}>
                      <Building2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white" />
                    </div>
                  ) : prop.houses > 0 ? (
                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${owner.color}, ${owner.color}cc)`, boxShadow: `0 0 8px ${owner.color}66, 0 0 16px ${owner.color}33`, border: '1.5px solid rgba(255,255,255,0.5)' }}>
                      <span className="text-[6px] sm:text-[7px] font-black text-white leading-none">{prop.houses}</span>
                    </div>
                  ) : (
                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${owner.color}, ${owner.color}cc)`, boxShadow: `0 0 8px ${owner.color}66, 0 0 16px ${owner.color}33`, border: '1.5px solid rgba(255,255,255,0.5)' }}>
                      <span className="text-[7px] sm:text-[8px] font-black text-white leading-none">{owner.username?.[0]?.toUpperCase()}</span>
                    </div>
                  )}
                </div>
                <div className="h-[6px] w-full" style={{ background: owner.color, boxShadow: `0 0 14px ${owner.color}88`, filter: 'brightness(1.4)' }} />
              </>
            )}
          </>
        )}
        {!isActiveProp && isCornerPos && (
          <div className="flex-1 flex items-center justify-center p-1 relative">
            <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-[#c9a04e]/[0.05] to-transparent pointer-events-none" />
            {pos === 0 && (
              <div className="text-center relative z-10">
                <svg viewBox="0 0 24 24" className="w-7 h-7 sm:w-8 sm:h-8 mx-auto mb-0.5 text-emerald-400 drop-shadow-lg" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.2" fill="currentColor" opacity="0.1" />
                  <path d="M12 4L14 10.5H21L15.5 14.5L17.5 21L12 17L6.5 21L8.5 14.5L3 10.5H10L12 4Z" fill="currentColor" opacity="0.7" />
                </svg>
                <div className="text-[11px] font-black text-emerald-400 tracking-widest drop-shadow">GO</div>
                <div className="text-[6px] text-emerald-400/70 font-semibold">COLLECT $200</div>
              </div>
            )}
            {pos === N - 1 && (
              <div className="text-center relative z-10">
                <svg viewBox="0 0 24 24" className="w-7 h-7 sm:w-8 sm:h-8 mx-auto mb-0.5 text-orange-300 drop-shadow-lg" fill="none">
                  <rect x="5" y="2" width="14" height="20" rx="3" stroke="currentColor" strokeWidth="1.5" fill="currentColor" opacity="0.1" />
                  <rect x="8" y="5" width="2" height="14" fill="currentColor" opacity="0.6" />
                  <rect x="11" y="5" width="2" height="14" fill="currentColor" opacity="0.6" />
                  <rect x="14" y="5" width="2" height="14" fill="currentColor" opacity="0.6" />
                  <line x1="5" y1="10" x2="19" y2="10" stroke="currentColor" strokeWidth="0.8" opacity="0.3" />
                  <circle cx="12" cy="18" r="1.5" fill="currentColor" opacity="0.3" />
                </svg>
                <div className="text-[9px] font-black text-orange-300 tracking-widest drop-shadow">JAIL</div>
              </div>
            )}
            {pos === 2 * (N - 1) && (
              <div className="text-center relative z-10">
                <svg viewBox="0 0 24 24" className="w-7 h-7 sm:w-8 sm:h-8 mx-auto mb-0.5 text-blue-300 drop-shadow-lg" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.2" fill="currentColor" opacity="0.08" />
                  <path d="M12 6C10 6 8 8 8 12C8 16 10 18 12 18C14 18 16 16 16 12C16 8 14 6 12 6Z" stroke="currentColor" strokeWidth="1.2" fill="currentColor" opacity="0.1" />
                  <path d="M12 9V13L14 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div className="text-[9px] font-black text-blue-300 tracking-widest drop-shadow">FREE</div>
                {(gameState?.freeParkingPool ?? 0) > 0 && (
                  <div className="text-[7px] text-emerald-400 font-bold drop-shadow">${gameState?.freeParkingPool}</div>
                )}
              </div>
            )}
            {pos === 3 * (N - 1) && (
              <div className="text-center relative z-10">
                <svg viewBox="0 0 24 24" className="w-7 h-7 sm:w-8 sm:h-8 mx-auto mb-0.5 text-red-300 drop-shadow-lg" fill="none">
                  <path d="M12 2L4 10H8V22H16V10H20L12 2Z" stroke="currentColor" strokeWidth="1.2" fill="currentColor" opacity="0.1" />
                  <path d="M12 10V16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <circle cx="12" cy="19" r="0.8" fill="currentColor" />
                </svg>
                <div className="text-[8px] font-black text-red-300 tracking-widest drop-shadow">GO TO JAIL</div>
              </div>
            )}
          </div>
        )}
        {!isActiveProp && !isCornerPos && (
          <div className="flex-1 flex items-center justify-center p-1">
            {space?.type === 'hazak' && <span className="text-[11px] sm:text-[12px] font-black text-purple-300 drop-shadow-sm">حظك</span>}
            {space?.type === 'mohakim' && <span className="text-[10px] sm:text-[11px] font-black text-rose-300 drop-shadow-sm">محاكمة</span>}
            {space?.type === 'hazak-mohakim' && <span className="text-[9px] sm:text-[10px] font-black text-amber-300 drop-shadow leading-tight text-center">حظك<br/><span className="text-rose-300">محكمة</span></span>}
            {space?.type === 'station' && <AirportIcon className="w-[16px] h-[16px] sm:w-[18px] sm:h-[18px] text-cyan-300 drop-shadow-sm" />}
            {space?.type === 'utility' && <Zap className="w-[16px] h-[16px] sm:w-[18px] sm:h-[18px] text-yellow-300 drop-shadow-sm" />}
          </div>
        )}
      </motion.div>
    );
  }

  function getTokenDisplayPosition(playerId: string): number {
    const anim = animatingTokens[playerId];
    if (anim) {
      if (anim.currentStep >= 0) return anim.steps[anim.currentStep];
      return anim.from;
    }
    const player = gameState?.players.find(p => p.id === playerId);
    return player?.position ?? 0;
  }

  const TOKEN_SIZE = 42;

  return (
    <div className={`h-screen bg-gradient-to-br ${currentTheme.bg} overflow-hidden flex flex-col`}>
      {/* ─── EGYPTIAN ORNAMENT TOP ─── */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#c9a04e] to-transparent opacity-50" />

      <header className={`${currentTheme.card} border-b border-[#c9a04e]/20 px-4 py-2.5 flex items-center justify-between shrink-0 z-20`}>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/')} className="btn-ghost !px-2 !py-1.5"><ArrowLeft className="w-4 h-4 text-[#c9a04e]/60 hover:text-white" /></button>
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#c9a04e] to-[#e8c56c] flex items-center justify-center shadow-xl shadow-[#c9a04e]/40 ring-1 ring-[#c9a04e]/30">
            <Crown className="w-4 h-4 text-[#0a0a1a]" />
          </div>
          <div>
            <p className="text-sm sm:text-base font-bold text-white tracking-tight">Royal Trade Egypt</p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[10px] sm:text-xs text-[#c9a04e]/60 font-medium">R{gameState?.round || 1}</span>
              <span className="w-1 h-1 rounded-full bg-[#c9a04e]/30" />
              <span className="text-[10px] sm:text-xs text-[#c9a04e]/50 capitalize">{gameState?.phase}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setShowAchievements(!showAchievements)} className="btn-ghost !px-2 !py-1.5"><Award className="w-4 h-4 text-[#c9a04e]/60 hover:text-white" /></button>
          <button onClick={() => setShowSkinPicker(!showSkinPicker)} className="btn-ghost !px-2 !py-1.5"><Sparkles className="w-4 h-4 text-[#c9a04e]/60 hover:text-white" /></button>
          <button onClick={toggleSound} className="btn-ghost !px-2 !py-1.5">{soundEnabled ? <Volume2 className="w-4 h-4 text-[#c9a04e]/60 hover:text-white" /> : <VolumeX className="w-4 h-4 text-[#c9a04e]/60 hover:text-white" />}</button>
          <button onClick={() => setShowLog(!showLog)} className="btn-ghost !px-2 !py-1 text-[10px] text-[#c9a04e]/60 hover:text-white font-medium">Log</button>
          <button onClick={() => setShowMobileChat(!showMobileChat)} className="lg:hidden btn-ghost !px-2 !py-1.5"><MessageCircle className="w-4 h-4 text-[#c9a04e]/60 hover:text-white" /></button>
          <button onClick={() => setShowMobilePanel(!showMobilePanel)} className="lg:hidden btn-ghost !px-2 !py-1.5"><Users className="w-4 h-4 text-[#c9a04e]/60 hover:text-white" /></button>
        </div>
      </header>

      {/* TOASTS */}
      <div className="fixed top-16 right-3 z-50 flex flex-col gap-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map(t => (
            <motion.div key={t.id} initial={{ opacity: 0, x: 100 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 100 }}
              className={`px-4 py-2 rounded-xl shadow-2xl text-xs sm:text-sm font-medium pointer-events-auto backdrop-blur-xl border ${
                t.type === 'rent' ? 'bg-red-900/70 border-red-500/30 text-red-200' :
                t.type === 'buy' ? 'bg-emerald-900/70 border-emerald-500/30 text-emerald-200' :
                t.type === 'bonus' ? 'bg-amber-900/70 border-amber-500/30 text-amber-200' :
                t.type === 'jail' ? 'bg-orange-900/70 border-orange-500/30 text-orange-200' :
                t.type === 'hazak' ? 'bg-purple-900/70 border-purple-500/30 text-purple-200' :
                t.type === 'mohakim' ? 'bg-rose-900/70 border-rose-500/30 text-rose-200' :
                t.type === 'hazak-mohakim' ? 'bg-amber-900/70 border-amber-500/30 text-amber-200' :
                t.type === 'error' ? 'bg-red-900/70 border-red-500/30 text-red-200' :
                t.type === 'bid' ? 'bg-amber-900/70 border-amber-500/30 text-amber-200' :
                'bg-white/10 border-white/20 text-white'
              }`}
            >{t.text}</motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* CARD POPUP */}
      <AnimatePresence>
        {cardPopup && (
          <motion.div initial={{ opacity: 0, scale: 0.8, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.8, y: -30 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-50 w-72"
          >
            <div className={`rounded-2xl p-5 shadow-2xl border backdrop-blur-2xl ${
              cardPopup.type === 'hazak'
                ? 'bg-gradient-to-br from-purple-950/95 to-indigo-950/95 border-purple-500/40 shadow-purple-500/20'
                : 'bg-gradient-to-br from-rose-950/95 to-pink-950/95 border-rose-500/40 shadow-rose-500/20'
            }`}>
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  cardPopup.type === 'hazak' ? 'bg-purple-500/20'
                    : 'bg-rose-500/20'
                }`}>
                  {(cardPopup.type === 'hazak')
                    ? <ChanceIcon className="w-5 h-5 text-purple-300" />
                    : <GavelIcon className="w-5 h-5 text-rose-300" />
                  }
                </div>
                <div>
                  <p className={`text-xs font-bold tracking-widest ${
                    cardPopup.type === 'hazak' ? 'text-purple-300'
                      : 'text-rose-300'
                  }`}>
                    {cardPopup.type === 'hazak' ? 'حظك' : 'محاكمة'}
                  </p>
                  <p className="text-lg font-bold text-white">{cardPopup.title}</p>
                  {cardPopup.titleEn && <p className="text-xs text-white/40 italic">{cardPopup.titleEn}</p>}
                </div>
              </div>
              <p className="text-sm text-white/90 leading-relaxed" dir="rtl">{cardPopup.descAr}</p>
              <p className="text-xs text-white/50 leading-relaxed mt-1 italic">{cardPopup.desc}</p>
              {cardPopup.amount !== undefined && (
                <div className={`mt-3 px-3 py-2 rounded-xl text-center font-bold text-sm ${
                  cardPopup.amount >= 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                }`}>
                  {cardPopup.amount >= 0 ? '+' : ''}${Math.abs(cardPopup.amount)}
                </div>
              )}
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 rotate-45 bg-inherit border-r border-b border-inherit" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DUAL CARD POPUP (حظ ومحكمة) */}
      <AnimatePresence>
        {dualCardPopup && (
          <motion.div initial={{ opacity: 0, scale: 0.8, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.8, y: -30 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-50 flex gap-3"
          >
            <div className="rounded-2xl p-4 shadow-2xl border backdrop-blur-2xl bg-gradient-to-br from-purple-950/95 to-indigo-950/95 border-purple-500/40 shadow-purple-500/20 w-64">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-purple-500/20">
                  <ChanceIcon className="w-4 h-4 text-purple-300" />
                </div>
                <div>
                  <p className="text-xs font-bold tracking-widest text-purple-300">حظك</p>
                  <p className="text-sm font-bold text-white">{dualCardPopup.hazak.title}</p>
                  {dualCardPopup.hazak.titleEn && <p className="text-[10px] text-white/40 italic">{dualCardPopup.hazak.titleEn}</p>}
                </div>
              </div>
              <p className="text-xs text-white/90 leading-relaxed" dir="rtl">{dualCardPopup.hazak.descAr}</p>
              <p className="text-[10px] text-white/50 leading-relaxed mt-1 italic">{dualCardPopup.hazak.desc}</p>
              {dualCardPopup.hazak.amount !== 0 && (
                <div className={`mt-2 px-2 py-1 rounded-lg text-center font-bold text-xs ${dualCardPopup.hazak.amount >= 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'}`}>
                  {dualCardPopup.hazak.amount >= 0 ? '+' : ''}${Math.abs(dualCardPopup.hazak.amount)}
                </div>
              )}
            </div>
            <div className="rounded-2xl p-4 shadow-2xl border backdrop-blur-2xl bg-gradient-to-br from-rose-950/95 to-pink-950/95 border-rose-500/40 shadow-rose-500/20 w-64">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-rose-500/20">
                  <GavelIcon className="w-4 h-4 text-rose-300" />
                </div>
                <div>
                  <p className="text-xs font-bold tracking-widest text-rose-300">محكمة</p>
                  <p className="text-sm font-bold text-white">{dualCardPopup.mohakim.title}</p>
                  {dualCardPopup.mohakim.titleEn && <p className="text-[10px] text-white/40 italic">{dualCardPopup.mohakim.titleEn}</p>}
                </div>
              </div>
              <p className="text-xs text-white/90 leading-relaxed" dir="rtl">{dualCardPopup.mohakim.descAr}</p>
              <p className="text-[10px] text-white/50 leading-relaxed mt-1 italic">{dualCardPopup.mohakim.desc}</p>
              {dualCardPopup.mohakim.amount !== 0 && (
                <div className={`mt-2 px-2 py-1 rounded-lg text-center font-bold text-xs ${dualCardPopup.mohakim.amount >= 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'}`}>
                  {dualCardPopup.mohakim.amount >= 0 ? '+' : ''}${Math.abs(dualCardPopup.mohakim.amount)}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AUCTION */}
      <AnimatePresence>
        {auctionState && (() => {
          const space = gameState?.spaces.find(s => s.id === auctionState.spaceId);
          const myPid = gameState?.players.find(p => p.userId === user?.id)?.id;
          const isAlive = auctionState.bidders.includes(myPid || '');
          const canAffordNext = (myPlayer?.money || 0) > auctionState.currentBid;
          const timerPct = auctionState.timeLeft / ((gameState as any)?.settings?.auctionTimerDuration || 4);
          return (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
              <motion.div initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 20 }}
                onClick={e => e.stopPropagation()}
                className="relative bg-gradient-to-br from-amber-900/90 to-orange-900/90 border border-amber-500/30 rounded-2xl p-5 w-full max-w-sm shadow-2xl backdrop-blur-2xl"
              >
                {/* Header */}
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
                    <Banknote className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-white">Auction</h3>
                    <p className="text-sm text-white/60">{space?.name || 'Property'}</p>
                  </div>
                </div>

                {/* Timer bar */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-white/40">Time left</span>
                    <span className={`text-sm font-bold ${auctionState.timeLeft <= 2 ? 'text-red-400' : 'text-amber-300'}`}>{auctionState.timeLeft}s</span>
                  </div>
                  <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: auctionState.timeLeft <= 2 ? '#ef4444' : '#f59e0b' }}
                      animate={{ width: `${timerPct * 100}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                </div>

                {/* Current bid */}
                <div className="bg-white/10 rounded-xl px-4 py-3 mb-4 text-center">
                  <p className="text-xs text-white/40">Current Bid</p>
                  <p className="text-3xl font-bold text-amber-300">${auctionState.currentBid.toLocaleString()}</p>
                  {auctionState.leaderId && (
                    <p className="text-xs text-white/50 mt-1">Led by <span className="text-white font-semibold">{gameState?.players.find(p => p.id === auctionState.leaderId)?.username}</span></p>
                  )}
                </div>

                {/* All players */}
                <div className="space-y-1.5 mb-4">
                  {(gameState?.players || []).filter(p => !p.bankrupt).map(p => {
                    const isLeader = auctionState.leaderId === p.id;
                    const isOut = !auctionState.bidders.includes(p.id);
                    const bid = auctionState.allBids[p.id];
                    return (
                      <div key={p.id} className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all ${
                        isLeader ? 'bg-amber-500/20 border border-amber-500/40' :
                        isOut ? 'bg-white/5 opacity-40' :
                        'bg-white/5'
                      }`}>
                        <div className="w-6 h-6 rounded-full flex items-center justify-center" style={{ background: p.color }}>
                          {(() => { const TokenIc = PREMIUM_TOKENS[p.tokenIndex % PREMIUM_TOKENS.length]; return <TokenIc size={12} />; })()}
                        </div>
                        <span className="text-sm text-white flex-1 truncate">{p.username}{p.userId === user?.id ? ' (you)' : ''}</span>
                        {isLeader && <span className="text-[10px] font-bold text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded-full">LEADING</span>}
                        {isOut && <span className="text-[10px] text-white/30">OUT</span>}
                        {bid && !isLeader && <span className="text-[10px] text-white/40">${bid}</span>}
                      </div>
                    );
                  })}
                </div>

                {/* Bid buttons */}
                {isAlive ? (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      {[2, 10, 100].map(inc => {
                        const nextBid = auctionState.currentBid + inc;
                        const afford = (myPlayer?.money || 0) > nextBid;
                        return (
                          <motion.button key={inc} whileHover={{ scale: afford ? 1.03 : 1 }} whileTap={{ scale: afford ? 0.97 : 1 }}
                            disabled={!afford}
                            onClick={() => handleAuctionBid(nextBid)}
                            className={`flex-1 py-3 rounded-xl font-bold text-sm shadow-lg transition-all ${
                              afford
                                ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-amber-600/30 hover:shadow-amber-600/50'
                                : 'bg-gray-700 text-gray-500 cursor-not-allowed shadow-none'
                            }`}
                          >+${inc}</motion.button>
                        );
                      })}
                    </div>
                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                      onClick={handleAuctionPass}
                      className="w-full py-2.5 rounded-xl bg-red-500/20 text-red-300 font-bold border border-red-500/30 text-sm"
                    >Pass</motion.button>
                  </div>
                ) : (
                  <div className="text-center py-3">
                    <p className="text-sm text-white/40">You are out of this auction</p>
                  </div>
                )}
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* BUY PROMPT */}
      <AnimatePresence>
        {buyPrompt && !isSpectator && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onClick={e => e.stopPropagation()}
              className="relative bg-gradient-to-br from-[#1a0f2e]/95 to-[#0f0a1f]/95 border border-[#c9a04e]/30 rounded-2xl p-6 w-full max-w-sm shadow-2xl shadow-[#c9a04e]/10 backdrop-blur-2xl"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#c9a04e] to-[#e8c56c] flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-[#0a0a1a]" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{buyPrompt.name}</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    {(() => { const cc = getCountryCode(buyPrompt.name, gameState?.mapId || 'egypt'); return cc ? <span className="text-[10px] font-bold text-[#c9a04e] bg-[#c9a04e]/20 px-1.5 py-0.5 rounded">{cc}</span> : null; })()}
                    <span className="text-sm text-white/60">Available for purchase</span>
                  </div>
                </div>
              </div>
              <p className="text-[#c9a04e] font-bold text-2xl mb-1">${buyPrompt.price.toLocaleString()}</p>
              {(() => {
                const sd = gameState?.spaces.find(s => s.id === buyPrompt.spaceId);
                if (sd?.type === 'property' && sd.rent) {
                  return (
                    <div className="space-y-0.5 mb-2">
                      <p className="text-white/40 text-[11px]">Base rent: <span className="text-white/60">${sd.rent[0]?.toLocaleString()}</span></p>
                      {sd.houseCost && <p className="text-white/40 text-[11px]">House cost: <span className="text-white/60">${sd.houseCost.toLocaleString()}</span></p>}
                    </div>
                  );
                }
                return null;
              })()}
              <p className="text-white/40 text-xs mb-1">Balance: ${myPlayer?.money.toLocaleString() || 0}</p>
              {!buyPrompt.canAfford && (
                <p className="text-red-400 text-xs mb-3 font-medium">Insufficient funds to purchase</p>
              )}
              <div className="flex gap-3">
                <motion.button whileHover={{ scale: buyPrompt.canAfford ? 1.02 : 1 }} whileTap={{ scale: buyPrompt.canAfford ? 0.98 : 1 }}
                  disabled={!buyPrompt.canAfford}
                  onClick={() => { handleBuy(buyPrompt.spaceId); setBuyPrompt(null); setHighlightedTile(null); }}
                  className={`flex-1 py-3 rounded-xl font-bold shadow-lg ${buyPrompt.canAfford
                    ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-emerald-600/30'
                    : 'bg-gray-700 text-gray-500 cursor-not-allowed shadow-none'
                  }`}
                ><Banknote className="w-4 h-4 inline mr-2 -mt-0.5" />Buy</motion.button>
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                  onClick={() => { getSocket().emit('auction-property', { spaceId: buyPrompt.spaceId }); setBuyPrompt(null); setHighlightedTile(null); }}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 text-white font-bold shadow-lg shadow-amber-600/20"
                >Auction</motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CHOOSE PLAYER MODAL */}
      <AnimatePresence>
        {choosePlayerMode && myPlayer && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-gradient-to-br from-[#1a0f2e]/95 to-[#0f0a1f]/95 border border-[#c9a04e]/30 rounded-2xl p-6 w-full max-w-sm shadow-2xl"
            >
              <h3 className="text-lg font-bold text-white mb-1">
                {choosePlayerMode.choiceType === 'player-pay'
                  ? `Pay $${choosePlayerMode.amount} to...`
                  : 'Give property to...'}
              </h3>
              <p className="text-white/40 text-xs mb-4">Choose a player</p>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {gameState?.players.filter(p => p.id !== myPlayer.id && !p.bankrupt).map(p => (
                  <button key={p.id}
                    onClick={() => {
                      getSocket().emit('choose-player', { targetPlayerId: p.id });
                    }}
                    className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 transition-all"
                  >
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold" style={{ background: p.color }}>
                      {p.username[0].toUpperCase()}
                    </div>
                    <span className="text-white/80 text-sm font-medium">{p.username}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CHOOSE PROPERTY MODAL (give property) */}
      <AnimatePresence>
        {choosePlayerMode?.choiceType === 'property-give' && choosePlayerMode.targetPlayerId && myPlayer && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-gradient-to-br from-[#1a0f2e]/95 to-[#0f0a1f]/95 border border-[#c9a04e]/30 rounded-2xl p-6 w-full max-w-sm shadow-2xl"
            >
              <h3 className="text-lg font-bold text-white mb-1">Choose a property to give away</h3>
              <p className="text-white/40 text-xs mb-4">
                Give to: {gameState?.players.find(p => p.id === choosePlayerMode.targetPlayerId)?.username}
              </p>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {myPlayer.properties.map(prop => {
                  const sp = gameState?.spaces.find(s => s.id === prop.spaceId);
                  return (
                    <button key={prop.spaceId}
                      onClick={() => {
                        getSocket().emit('choose-property-give', { spaceId: prop.spaceId });
                      }}
                      className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 transition-all"
                    >
                      {sp?.color && <div className="w-3 h-3 rounded-full shrink-0" style={{ background: sp.color }} />}
                      <span className="text-white/80 text-sm">{sp?.name || `#${prop.spaceId}`}</span>
                    </button>
                  );
                })}
                {myPlayer.properties.length === 0 && (
                  <p className="text-white/30 text-xs text-center">No properties to give</p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSkinPicker && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            className={`absolute top-12 right-4 z-30 ${currentTheme.card} border border-white/10 rounded-2xl p-4 w-64 shadow-2xl`}
          >
            <p className="text-sm font-bold text-white mb-3">Choose Skin</p>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(SKINS).map(([key, val]) => (
                <button key={key} onClick={() => { setSkin(key); setShowSkinPicker(false); }}
                  className={`p-3 rounded-xl text-left transition-all ${skin === key ? 'ring-2 ring-[#c9a04e] bg-white/10' : 'bg-white/5 hover:bg-white/10'}`}
                >
                  <div className={`w-full h-6 rounded-lg bg-gradient-to-r ${val.highlight} mb-1`} />
                  <p className="text-xs font-medium text-white">{val.name}</p>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
        {/* ─── LEFT: CHAT + LOG ─── */}
        <div className={`${showMobileChat ? 'fixed inset-0 z-40 flex' : 'hidden'} lg:flex w-60 ${currentTheme.card} lg:border-r border-[#c9a04e]/10 flex-col shrink-0`}>
          <div className="flex items-center gap-2 p-3 border-b border-[#c9a04e]/10">
            <MessageCircle className="w-4 h-4 text-[#c9a04e]/70" />
            <span className="text-sm font-semibold text-white">Chat</span>
            <button onClick={() => setShowMobileChat(false)} className="ml-auto lg:hidden text-white/60 hover:text-white text-sm px-2 py-1 rounded-lg hover:bg-white/10">X</button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-1.5 min-h-0">
            {chatMsgs.map((m, i) => (
              <div key={i} className="text-xs"><span className="font-semibold text-[#c9a04e]/80">{m.username}: </span><span className="text-white/70">{m.message}</span></div>
            ))}
            <div ref={chatEndRef} />
          </div>
          <div className="p-3 border-t border-[#c9a04e]/10 flex gap-2">
            <input className="flex-1 bg-white/5 border border-[#c9a04e]/20 rounded-lg px-3 py-2 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#c9a04e]/50"
              placeholder="Chat..." value={chatMsg} onChange={e => setChatMsg(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendChat()} />
            <button onClick={sendChat} className="btn-ghost !px-2 !py-2"><Send className="w-3.5 h-3.5 text-[#c9a04e]/70" /></button>
          </div>
        </div>

        {/* ─── CENTER: BOARD ─── */}
        <div className="flex-1 flex items-center justify-center p-3 sm:p-4 relative min-h-0">
          {/* Board outer glow */}
          <div className="absolute w-[calc(100%-10px)] h-[calc(100%-10px)] max-w-[1200px] max-h-[1200px] rounded-2xl opacity-40 pointer-events-none"
            style={{
              background: 'radial-gradient(ellipse at center, rgba(201,160,78,0.15) 0%, transparent 70%)',
              boxShadow: '0 0 80px rgba(201,160,78,0.15), 0 0 160px rgba(201,160,78,0.08)',
            }}
          />
          <div ref={boardRef} className="relative w-full h-full max-w-[1180px] max-h-[1180px] aspect-square">
            <div className="absolute inset-0 rounded-xl opacity-[0.16] pointer-events-none overflow-hidden">
              <svg viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
                <defs>
                  <pattern id="sandtex" x="0" y="0" width="50" height="50" patternUnits="userSpaceOnUse">
                    <circle cx="12" cy="18" r="1.5" fill="white" opacity="0.3" />
                    <circle cx="38" cy="42" r="1" fill="white" opacity="0.2" />
                    <circle cx="48" cy="8" r="1.8" fill="white" opacity="0.15" />
                    <circle cx="25" cy="38" r="0.8" fill="white" opacity="0.22" />
                    <circle cx="5" cy="42" r="1.2" fill="white" opacity="0.18" />
                    <circle cx="42" cy="25" r="0.7" fill="white" opacity="0.15" />
                    <circle cx="18" cy="3" r="1" fill="white" opacity="0.12" />
                    <circle cx="32" cy="12" r="0.6" fill="white" opacity="0.1" />
                  </pattern>
                  <pattern id="hieroglyphs" x="0" y="0" width="100" height="100" patternUnits="userSpaceOnUse">
                    <path d="M12 12 L12 20 L20 20 L20 12 Z" fill="none" stroke="white" strokeWidth="0.6" opacity="0.07" />
                    <path d="M12 12 Q12 7 16 7 Q20 7 20 12" fill="none" stroke="white" strokeWidth="0.6" opacity="0.07" />
                    <circle cx="16" cy="16" r="2" fill="none" stroke="white" strokeWidth="0.4" opacity="0.07" />
                    <path d="M55 55 L55 63 L63 63 L63 55 Z" fill="none" stroke="white" strokeWidth="0.6" opacity="0.07" />
                    <path d="M55 59 L63 59" fill="none" stroke="white" strokeWidth="0.4" opacity="0.07" />
                    <circle cx="59" cy="58" r="1.5" fill="none" stroke="white" strokeWidth="0.3" opacity="0.07" />
                    <path d="M82 20 L82 28 L90 28 L90 20 Z" fill="none" stroke="white" strokeWidth="0.5" opacity="0.06" />
                    <path d="M82 24 L90 24" fill="none" stroke="white" strokeWidth="0.3" opacity="0.06" />
                    <path d="M20 80 L20 87 L28 87 L28 80 Z" fill="none" stroke="white" strokeWidth="0.5" opacity="0.06" />
                    <path d="M20 83 L28 83" fill="none" stroke="white" strokeWidth="0.3" opacity="0.06" />
                  </pattern>
                </defs>
                <rect width="100" height="100" fill="url(#sandtex)" />
                <rect width="100" height="100" fill="url(#hieroglyphs)" />
                {/* Sun disc */}
                <circle cx="50" cy="20" r="14" fill="white" opacity="0.05" />
                <circle cx="50" cy="20" r="9" fill="none" stroke="white" strokeWidth="0.8" opacity="0.07" />
                {/* Sun rays */}
                <g opacity="0.06">
                  <line x1="38" y1="20" x2="33" y2="10" stroke="white" strokeWidth="1" />
                  <line x1="41" y1="17" x2="37" y2="7" stroke="white" strokeWidth="1" />
                  <line x1="44" y1="14" x2="41" y2="4" stroke="white" strokeWidth="1" />
                  <line x1="62" y1="20" x2="67" y2="10" stroke="white" strokeWidth="1" />
                  <line x1="59" y1="17" x2="63" y2="7" stroke="white" strokeWidth="1" />
                  <line x1="56" y1="14" x2="59" y2="4" stroke="white" strokeWidth="1" />
                  <line x1="50" y1="10" x2="50" y2="2" stroke="white" strokeWidth="1" />
                </g>
                {/* Pyramids */}
                <g opacity="0.12">
                  <polygon points="8,100 20,28 32,100" fill="white" />
                  <polygon points="3,100 12,42 21,100" fill="white" opacity="0.7" />
                  <polygon points="25,100 35,32 45,100" fill="white" opacity="0.85" />
                  <polygon points="40,100 48,48 56,100" fill="white" opacity="0.75" />
                  <polygon points="52,100 62,30 72,100" fill="white" opacity="0.65" />
                  <polygon points="65,100 75,42 85,100" fill="white" opacity="0.55" />
                  <polygon points="72,100 82,52 92,100" fill="white" opacity="0.45" />
                </g>
                {/* Nile river */}
                <path d="M48,0 Q52,25 46,50 Q40,75 50,100" stroke="white" strokeWidth="2.5" fill="none" opacity="0.08" strokeLinecap="round" />
                <path d="M52,0 Q56,25 50,50 Q44,75 54,100" stroke="white" strokeWidth="1.5" fill="none" opacity="0.05" strokeLinecap="round" />
                {/* Horizon line */}
                <line x1="0" y1="70" x2="100" y2="70" stroke="white" strokeWidth="0.5" opacity="0.06" />
                {/* Hieroglyph text */}
                <g opacity="0.05">
                  <text x="50" y="95" textAnchor="middle" fill="white" fontSize="11" fontFamily="serif">&#x2E06; &#x2E0A; &#x2E04; &#x2E1C; &#x2E22;</text>
                </g>
              </svg>
            </div>
            <div className="absolute inset-0 bg-gradient-to-br from-[#c9a04e]/[0.04] to-transparent rounded-xl pointer-events-none" />
            <div className="grid w-full h-full gap-[3px]" style={{
              gridTemplateColumns: `${cornerFactor}fr repeat(${N - 2}, 1fr) ${cornerFactor}fr`,
              gridTemplateRows: `${cornerFactor}fr repeat(${N - 2}, 1fr) ${cornerFactor}fr`,
            }}>
              {gameState?.spaces.map(s => renderTile(s.id))}

              {/* ─── CENTER AREA ─── */}
              <div style={{ gridRow: `2 / ${N}`, gridColumn: `2 / ${N}` }}
                className="flex items-center justify-center relative"
              >
                <div className="absolute inset-[15%] rounded-full border border-[#c9a04e]/10 opacity-40" />
                <div className="absolute inset-[28%] rounded-full border border-[#c9a04e]/8 opacity-30" />
                <div className="absolute inset-[40%] rounded-full border border-[#c9a04e]/6 opacity-20" />

                {/* ── DECK CARDS (center, top-left, beside each other) ── */}
                <div className="absolute top-[8%] left-[8%] z-30 flex gap-2">
                  {(() => {
                    const isMyCardSelection = cardSelectionActive && cardSelectionPlayerId === myPlayer?.id && !isSpectator;
                    const hazakEnabled = isMyCardSelection && (cardSelectionSpaceType === 'hazak' || cardSelectionSpaceType === 'hazak-mohakim') && !pulledDecks.has('hazak');
                    const mohakimEnabled = isMyCardSelection && (cardSelectionSpaceType === 'mohakim' || cardSelectionSpaceType === 'hazak-mohakim') && !pulledDecks.has('mohakim');
                    return (<>
                  <motion.button
                    whileHover={hazakEnabled ? { scale: 1.08, y: -4 } : {}}
                    whileTap={hazakEnabled ? { scale: 0.95 } : {}}
                    onClick={() => { if (hazakEnabled) handlePullCard('hazak'); }}
                    className={`w-[70px] h-[95px] sm:w-[80px] sm:h-[110px] rounded-xl border-2 flex flex-col items-center justify-center gap-1 relative overflow-hidden transition-all ${
                      hazakEnabled
                        ? 'bg-gradient-to-br from-purple-900 to-indigo-950 border-purple-400 shadow-xl shadow-purple-500/30 cursor-pointer hover:border-purple-300'
                        : 'bg-gradient-to-br from-purple-900/50 to-indigo-950/50 border-purple-500/20 opacity-50 cursor-default'
                    }`}
                  >
                    <div className="text-[9px] sm:text-[10px] text-purple-400/60 font-medium tracking-wider">HAZAK</div>
                    <div className="text-[16px] sm:text-[18px] font-black text-purple-200 leading-none" style={{ fontFamily: 'Arial, sans-serif' }}>حظك</div>
                    <div className="w-6 h-0.5 bg-purple-400/30 rounded-full mt-1" />
                    {hazakEnabled && (
                      <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.5, repeat: Infinity }}
                        className="absolute inset-0 border-2 border-purple-400 rounded-xl pointer-events-none"
                      />
                    )}
                  </motion.button>
                  <motion.button
                    whileHover={mohakimEnabled ? { scale: 1.08, y: -4 } : {}}
                    whileTap={mohakimEnabled ? { scale: 0.95 } : {}}
                    onClick={() => { if (mohakimEnabled) handlePullCard('mohakim'); }}
                    className={`w-[70px] h-[95px] sm:w-[80px] sm:h-[110px] rounded-xl border-2 flex flex-col items-center justify-center gap-1 relative overflow-hidden transition-all ${
                      mohakimEnabled
                        ? 'bg-gradient-to-br from-rose-900 to-pink-950 border-rose-400 shadow-xl shadow-rose-500/30 cursor-pointer hover:border-rose-300'
                        : 'bg-gradient-to-br from-rose-900/50 to-pink-950/50 border-rose-500/20 opacity-50 cursor-default'
                    }`}
                  >
                    <div className="text-[9px] sm:text-[10px] text-rose-400/60 font-medium tracking-wider">MOHAKIM</div>
                    <div className="text-[14px] sm:text-[16px] font-black text-rose-200 leading-none" style={{ fontFamily: 'Arial, sans-serif' }}>محاكمة</div>
                    <div className="w-6 h-0.5 bg-rose-400/30 rounded-full mt-1" />
                    {mohakimEnabled && (
                      <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.5, repeat: Infinity }}
                        className="absolute inset-0 border-2 border-rose-400 rounded-xl pointer-events-none"
                      />
                    )}
                  </motion.button>
                    </>);
                  })()}
                </div>

                <div className="text-center p-3 w-full max-w-[240px] z-10">
                  {/* ── EVENT FEED ── */}
                  {gameLog.length > 0 && (
                    <div className="mb-2 max-h-[120px] overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-white/10">
                      {gameLog.slice(-8).map((entry, i) => (
                        <p key={i} className={`text-[10px] sm:text-[11px] leading-snug break-words ${
                          entry.type === 'buy' ? 'text-emerald-300/70' :
                          entry.type === 'rent' ? 'text-red-300/70' :
                          entry.type === 'dice' ? 'text-[#c9a04e]/70' :
                          entry.type === 'land' ? 'text-white/50' :
                          entry.type === 'salary' ? 'text-emerald-400/70' :
                          entry.type === 'bonus' ? 'text-emerald-300/70' :
                          entry.type === 'tax' ? 'text-orange-300/70' :
                          entry.type === 'jail' ? 'text-orange-300/70' :
                          entry.type === 'hazak' ? 'text-purple-300/70' :
                          entry.type === 'mohakim' ? 'text-rose-300/70' :
                          entry.type === 'hazak-mohakim' ? 'text-amber-300/70' :
                          entry.type === 'turn' ? 'text-indigo-300/70 font-semibold' :
                          'text-white/50'
                        }`}>{entry.message}</p>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-center gap-2 mb-2">
                    <span className="w-6 h-px bg-gradient-to-r from-transparent to-[#c9a04e]/30" />
                    <span className="text-[10px] sm:text-xs font-bold text-[#c9a04e]/40 uppercase tracking-[0.25em]">Royal Trade Egypt</span>
                    <span className="w-6 h-px bg-gradient-to-l from-transparent to-[#c9a04e]/30" />
                  </div>

                  {/* ── 3D DICE ── */}
                  <div className="flex justify-center mb-3">
                    <Dice3D value1={dice1} value2={dice2} rolling={rolling} settling={settling} />
                  </div>

                  {/* ── JAIL OPTIONS ── */}
                  {isMyTurn && myPlayer?.inJail && gameState?.phase === 'roll' && (
                    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                      className="mb-2 p-3 rounded-xl bg-gradient-to-br from-yellow-900/60 to-orange-900/60 border border-yellow-500/30"
                    >
                      <p className="text-xs font-bold text-yellow-300 mb-2">You are in Jail!</p>
                      <div className="flex flex-col gap-1.5">
                        {gameState?.settings?.jailPayEnabled !== false && (
                          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                            onClick={() => getSocket().emit('pay-jail-fine')}
                            disabled={(myPlayer?.money || 0) < 50}
                            className="w-full py-1.5 rounded-lg bg-gradient-to-r from-amber-600 to-orange-600 text-white font-bold text-[10px] disabled:opacity-40"
                          >Pay $50 Fine</motion.button>
                        )}
                        {(myPlayer?.jailFreeCards || 0) > 0 && (
                          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                            onClick={() => getSocket().emit('use-jail-free-card')}
                            className="w-full py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-[10px]"
                          >Use Free Card ({myPlayer?.jailFreeCards})</motion.button>
                        )}
                        <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                          onClick={handleRoll}
                          className="w-full py-1.5 rounded-lg bg-white/10 text-white font-bold text-[10px] border border-white/20"
                        >Roll for Release</motion.button>
                      </div>
                    </motion.div>
                  )}

                  {/* ── ACTION BUTTONS ── */}
                  {gameState?.phase === 'roll' && isMyTurn && !myPlayer?.inJail && (myPlayer?.money || 0) < 0 && (
                    <div className="text-center px-4">
                      <p className="text-red-400 text-xs font-bold mb-1">You are in DEBT!</p>
                      <p className="text-red-300/50 text-[10px]">Sell houses, mortgage properties, or trade to recover.</p>
                    </div>
                  )}
                  {gameState?.phase === 'roll' && isMyTurn && !myPlayer?.inJail && (myPlayer?.money || 0) >= 0 && (<>
                    <motion.button whileHover={{ scale: 1.05, boxShadow: '0 0 30px rgba(201,160,78,0.5), inset 0 1px 0 rgba(255,255,255,0.3)' }} whileTap={{ scale: 0.95 }}
                      onClick={handleRoll} disabled={rolling || isAnimating}
                      className="px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl bg-gradient-to-r from-[#c9a04e] to-[#e8c56c] text-[#0a0a1a] font-black shadow-xl shadow-[#c9a04e]/40 flex items-center gap-2 mx-auto text-xs sm:text-sm border border-[#f5dd88]/30 disabled:opacity-40 disabled:cursor-not-allowed"
                    ><Dice5 className="w-4 h-4 sm:w-5 sm:h-5" /> Roll Dice</motion.button>
                    {/* TEMP TEST BUTTON - REMOVE AFTER TESTING */}
                    <button onClick={() => getSocket().emit('test-free-move')}
                      className="mt-2 px-3 py-1 rounded-lg bg-red-500/80 text-white text-[10px] font-bold border border-red-400/50 hover:bg-red-500"
                    >[TEST] Free Move Card</button>
                  </>)}
                  {gameState?.phase === 'action' && isMyTurn && (
                    <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} whileHover={{ scale: 1.05, boxShadow: '0 0 30px rgba(16,185,129,0.4)' }}
                      onClick={handleEndTurn}
                      className="px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-green-500 text-white font-black shadow-xl shadow-emerald-600/40 flex items-center gap-2 mx-auto text-xs sm:text-sm border border-emerald-400/30"
                    ><ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" /> End Turn</motion.button>
                  )}
                  {!isMyTurn && gameState?.phase !== 'game-over' && (
                    <p className="text-[#c9a04e]/40 text-xs italic">Waiting for <span className="font-bold text-[#c9a04e]/60">{currentPlayer?.username}</span>...</p>
                  )}
                  {gameState?.finished && (
                    <div className="text-center">
                      <Crown className="w-8 h-8 sm:w-10 sm:h-10 text-[#c9a04e] mx-auto mb-1" />
                      <p className="text-base sm:text-lg font-bold text-[#c9a04e]">Game Over!</p>
                      <p className="text-xs sm:text-sm text-white/60 mt-1">{gameState.players.find(p => p.id === gameState.winnerId)?.username} wins!</p>
                      <button onClick={() => navigate('/')} className="btn-ghost mt-2 text-xs text-[#c9a04e]/70">Lobby</button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ─── TOKEN OVERLAY ─── */}
            <div className="absolute inset-0 pointer-events-none z-10" style={{ margin: '1px' }}>
              <AnimatePresence>
                {gameState?.players.filter(p => !p.bankrupt && gameState.turnOrder.includes(p.id)).map(p => {
                  const displayPos = getTokenDisplayPosition(p.id);
                  const pos = tilePositions[displayPos];
                  if (!pos) return null;
                  const TokenIcon = PREMIUM_TOKENS[p.tokenIndex % PREMIUM_TOKENS.length];
                  const isAnimating = animatingTokens[p.id]?.currentStep >= 0;
                  const allOnTile = (gameState?.players || []).filter(pp => !pp.bankrupt && gameState.turnOrder.includes(pp.id) && getTokenDisplayPosition(pp.id) === displayPos);
                  const offsetX = allOnTile.findIndex(pp => pp.id === p.id) * 14;
                  const isActive = gameState.turnOrder[gameState.currentTurn] === p.id;

                  return (
                    <motion.div
                      key={`token-${p.id}`}
                      initial={false}
                      animate={{
                        x: pos.x + offsetX - TOKEN_SIZE / 2,
                        y: pos.y - TOKEN_SIZE / 2,
                        scale: isAnimating ? 1.15 : 1,
                      }}
                      transition={{ type: 'spring', stiffness: 350, damping: 28, mass: 0.8 }}
                      className="absolute flex items-center justify-center z-20 cursor-pointer"
                      style={{
                        width: TOKEN_SIZE,
                        height: TOKEN_SIZE,
                        color: p.color,
                        filter: `drop-shadow(0 0 6px ${p.color}88) drop-shadow(0 0 12px ${p.color}44)`,
                      }}
                      title={p.username}
                    >
                      {isActive && (
                        <motion.div
                          className="absolute -inset-2 rounded-full"
                          style={{ border: `2px solid ${p.color}`, boxShadow: `0 0 10px ${p.color}66` }}
                          animate={{ scale: [1, 1.4, 1], opacity: [0.7, 0, 0.7] }}
                          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                        />
                      )}
                      <TokenIcon size={TOKEN_SIZE} />
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>

          {/* ─── PROPERTY INSPECTOR ─── */}
          <AnimatePresence>
            {selectedProp !== null && (() => {
              const selProp = gameState?.properties.find(pp => pp.spaceId === selectedProp) || null;
              const selOwner = selProp?.ownerId ? gameState?.players.find(pl => pl.id === selProp.ownerId) : null;
              const spaceData = gameState?.spaces.find(s => s.id === selectedProp);
              const spaceColor = spaceData?.color || '#666';
              const isMobileView = isMobile;
              const isOnProperty = myPlayer?.position === selectedProp;
              const canBuy = isMyTurn && !selOwner && selProp && !selProp.ownerId && isOnProperty && gameState?.phase === 'action';

              return (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className={`fixed inset-0 z-50 flex ${isMobileView ? 'items-end' : 'items-center justify-center'} p-4`}
                  onClick={() => setSelectedProp(null)}
                >
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
                  <motion.div initial={isMobileView ? { y: '100%' } : { scale: 0.9, opacity: 0, y: 20 }}
                    animate={isMobileView ? { y: 0 } : { scale: 1, opacity: 1, y: 0 }}
                    exit={isMobileView ? { y: '100%' } : { scale: 0.9, opacity: 0, y: 20 }}
                    transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                    onClick={e => e.stopPropagation()}
                    className={`${isMobileView ? 'w-full rounded-t-2xl' : 'w-full max-w-sm rounded-2xl'} ${currentTheme.card} border border-[#c9a04e]/20 shadow-2xl overflow-hidden`}
                  >
                    <div className="h-2" style={{ background: spaceColor }} />
                    <div className="p-5">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <div className="w-3 h-3 rounded-full" style={{ background: spaceColor }} />
                            <h3 className="font-bold text-lg text-white truncate">{spaceData?.name || ''}</h3>
                            {(() => { const cc = getCountryCode(spaceData?.name || '', gameState?.mapId || 'egypt'); return cc ? <span className="text-[10px] font-bold text-[#c9a04e]/70 bg-[#c9a04e]/10 px-1.5 py-0.5 rounded">{cc}</span> : null; })()}
                          </div>
                          <p className="text-sm text-white/50">
                            {spaceData?.type === 'property' ? `Property - $${spaceData?.price?.toLocaleString()}` : spaceData?.type === 'station' ? 'Station' : spaceData?.type === 'utility' ? 'Utility' : spaceData?.type}
                          </p>
                        </div>
                        <button onClick={() => setSelectedProp(null)}
                          className="text-white/50 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition-all shrink-0"
                        >X</button>
                      </div>

                      {selOwner ? (
                        <div className="flex items-center gap-2 bg-white/5 rounded-xl px-4 py-3 mb-4">
                          <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: selOwner.color }}>
                            {(() => { const OIcon = PREMIUM_TOKENS[selOwner.tokenIndex % PREMIUM_TOKENS.length]; return <div className="text-white"><OIcon size={16} /></div>; })()}
                          </div>
                          <div><p className="text-xs text-white/40">Owned by</p><p className="text-sm font-semibold text-white">{selOwner.username}</p></div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3 mb-4">
                          <Banknote className="w-4 h-4 text-emerald-400" />
                          <p className="text-sm font-medium text-emerald-300">Available for ${spaceData?.price?.toLocaleString() || 0}</p>
                        </div>
                      )}

                      {selProp && selProp.houses > 0 && (
                        <div className="flex items-center gap-2 bg-white/5 rounded-xl px-4 py-3 mb-4">
                           {selProp.houses === 4 ? <Building2 className="w-4 h-4 text-red-400" /> : <Home className="w-4 h-4 text-emerald-400" />}
                           <p className="text-sm text-white/70">{selProp.houses === 4 ? 'Hotel' : `${selProp.houses} house${selProp.houses > 1 ? 's' : ''}`}</p>
                        </div>
                      )}

                      {selProp?.mortgaged && (
                        <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 mb-4">
                          <Lock className="w-4 h-4 text-red-400" />
                          <p className="text-sm font-medium text-red-300">Mortgaged</p>
                        </div>
                      )}

                      {selProp && spaceData?.rent && spaceData.type === 'property' && (
                        <div className="bg-white/5 rounded-xl px-4 py-3 mb-4">
                          <p className="text-xs font-semibold text-[#c9a04e]/70 uppercase tracking-wider mb-2">Rent Table</p>
                          <div className="space-y-1">
                            {[
                              { label: 'Base Rent', value: spaceData.rent[0], active: selProp.houses === 0 },
                              { label: '1 House', value: spaceData.rent[1], active: selProp.houses === 1 },
                              { label: '2 Houses', value: spaceData.rent[2], active: selProp.houses === 2 },
                              { label: '3 Houses', value: spaceData.rent[3], active: selProp.houses === 3 },
                              { label: 'Hotel', value: spaceData.rent[4], active: selProp.houses === 4 },
                            ].map((row, ri) => (
                              <div key={ri} className={`flex items-center justify-between px-2 py-1 rounded-lg text-xs ${
                                row.active ? 'bg-emerald-500/15 text-emerald-300 font-bold' : 'text-white/50'
                              }`}>
                                <span>{row.label}</span>
                                <span>${row.value.toLocaleString()}</span>
                              </div>
                            ))}
                          </div>
                          {spaceData.houseCost && (
                            <div className="flex items-center justify-between px-2 py-1.5 mt-2 rounded-lg bg-amber-500/10 text-amber-300 text-xs">
                              <span className="flex items-center gap-1"><Home className="w-3 h-3" /> House Cost</span>
                              <span>${spaceData.houseCost.toLocaleString()}</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between px-2 py-1.5 mt-1 rounded-lg bg-red-500/10 text-red-300 text-xs">
                            <span className="flex items-center gap-1"><Lock className="w-3 h-3" /> Mortgage Value</span>
                            <span>${Math.floor((spaceData.price || 0) * 0.5).toLocaleString()}</span>
                          </div>
                        </div>
                      )}
                      {selProp && spaceData?.rent && (spaceData.type === 'station' || spaceData.type === 'utility') && (
                        <div className="flex items-center gap-2 bg-white/5 rounded-xl px-4 py-3 mb-4">
                          <Banknote className="w-4 h-4 text-yellow-400" />
                          <p className="text-sm text-white/70">Rent: ${spaceData.rent[Math.min(selProp.houses, spaceData.rent.length - 1)].toLocaleString()}</p>
                        </div>
                      )}

                      <div className="flex flex-col gap-2">
                        {canBuy && (
                          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                            onClick={() => { handleBuy(selectedProp); setSelectedProp(null); }}
                            className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-green-600 text-white font-bold shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
                          ><Banknote className="w-4 h-4" /> Buy ${spaceData?.price?.toLocaleString() || 0}</motion.button>
                        )}
                        {isMyTurn && selOwner?.id === myPlayer?.id && selProp && selProp.houses < 4 && (
                          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                            onClick={() => { handleBuild(selectedProp); setSelectedProp(null); }}
                            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 text-white font-bold shadow-lg shadow-amber-600/20 flex items-center justify-center gap-2"
                          ><Home className="w-4 h-4" /> Build (${spaceData?.houseCost?.toLocaleString() || 0})</motion.button>
                        )}
                        {isMyTurn && selOwner?.id === myPlayer?.id && selProp && selProp.houses > 0 && (
                          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                            onClick={() => { getSocket().emit('sell-house', { spaceId: selectedProp }); setSelectedProp(null); }}
                            className="w-full py-3 rounded-xl bg-red-500/20 text-red-300 font-bold border border-red-500/30 flex items-center justify-center gap-2"
                          ><Home className="w-4 h-4" /> Sell ${Math.floor((spaceData?.houseCost || 0) * 0.5).toLocaleString()}</motion.button>
                        )}
                        {isMyTurn && selOwner?.id === myPlayer?.id && selProp && !selProp.mortgaged && (
                          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                            onClick={() => { handleMortgage(selectedProp); setSelectedProp(null); }}
                            className="w-full py-3 rounded-xl bg-red-500/20 text-red-300 font-bold border border-red-500/30 flex items-center justify-center gap-2"
                          ><Lock className="w-4 h-4" /> Mortgage (${Math.floor((spaceData?.price || 0) * 0.5).toLocaleString()})</motion.button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              );
            })()}
          </AnimatePresence>
        </div>

        {/* ─── RIGHT: PLAYERS ─── */}
        <div className={`${showMobilePanel ? 'fixed bottom-0 left-0 right-0 z-40 max-h-[70vh] rounded-t-2xl shadow-2xl' : 'hidden'} lg:flex w-72 ${currentTheme.card} lg:border-l border-[#c9a04e]/10 flex-col shrink-0 overflow-y-auto`}>
          <div className="flex items-center gap-2 p-3 border-b border-[#c9a04e]/10 sticky top-0 bg-inherit backdrop-blur-xl">
            <Users className="w-4 h-4 text-[#c9a04e]/70" />
            <span className="text-sm font-semibold text-white">Players</span>
            <span className="ml-auto text-xs text-[#c9a04e]/50">FP: ${gameState?.freeParkingPool || 0}</span>
            <button onClick={() => setShowMobilePanel(false)} className="lg:hidden text-white/60 hover:text-white text-sm px-2 py-1 rounded-lg hover:bg-white/10">X</button>
          </div>
          <div className="flex-1 space-y-2 p-3">
            {gameState?.players.map((p, i) => {
              const PTIcon = PREMIUM_TOKENS[p.tokenIndex % PREMIUM_TOKENS.length];
              const isCurrentTurn = gameState.turnOrder[gameState.currentTurn] === p.id && !p.bankrupt;
              const pos = gameState?.spaces.find(s => s.id === p.position);
              return (
                <motion.div key={p.id} animate={{ scale: isCurrentTurn ? 1.02 : 1 }}
                  className={`p-3 rounded-2xl transition-all ${isCurrentTurn ? 'bg-white/10 border border-[#c9a04e]/30 shadow-lg shadow-[#c9a04e]/10' : 'bg-white/[0.04] border border-transparent'} ${p.bankrupt ? 'opacity-30' : ''}`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div className="relative">
                      <div className="w-7 h-7" style={{ borderRadius: 6, background: `linear-gradient(135deg, ${p.color}, ${p.color}dd)`, boxShadow: `0 2px 6px ${p.color}44` }}>
                        <div className="w-full h-full flex items-center justify-center" style={{ color: 'white' }}>
                          <PTIcon size={14} />
                        </div>
                      </div>
                      {isCurrentTurn && (
                        <motion.div className="absolute -inset-1 rounded-full border-2 border-[#c9a04e]"
                          animate={{ scale: [1, 1.35, 1], opacity: [0.6, 0, 0.6] }}
                          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                        />
                      )}
                    </div>
                    <span className="text-sm font-medium text-white truncate">{p.username}</span>
                    {p.userId === user?.id && <span className="text-[10px] text-[#c9a04e]/60">(you)</span>}
                    {isCurrentTurn && <span className="ml-auto w-2 h-2 rounded-full bg-[#c9a04e] animate-pulse" />}
                  </div>
                  <p className="text-lg font-bold" style={{ color: p.money > 0 ? '#34d399' : '#ef4444' }}>${p.money.toLocaleString()}</p>
                  <div className="flex items-center gap-3 mt-1 text-xs text-white/50">
                    <span className="flex items-center gap-1"><Home className="w-3 h-3" />{p.properties.length}</span>
                    <span>NW: ${p.netWorth.toLocaleString()}</span>
                  </div>
                  <div className="text-[10px] text-white/40 mt-0.5">
                    at {pos?.name || `#${p.position}`}
                  </div>
                  {p.inJail && <span className="inline-block mt-1 px-2 py-0.5 rounded-lg bg-yellow-500/20 text-yellow-300 text-[10px] font-semibold">JAIL ({p.jailTurns || 0}/3){p.jailFreeCards > 0 ? '+CARD' : ''}</span>}
                  {p.skipNextTurn && <span className="inline-block mt-1 px-2 py-0.5 rounded-lg bg-orange-500/20 text-orange-300 text-[10px] font-semibold">FREE PARKING - SKIP</span>}
                  {p.bankrupt && <span className="inline-block mt-1 px-2 py-0.5 rounded-lg bg-red-500/20 text-red-300 text-[10px] font-semibold">BANKRUPT</span>}
                  {!p.bankrupt && p.money < 0 && <span className="inline-block mt-1 px-2 py-0.5 rounded-lg bg-red-500/20 text-red-300 text-[10px] font-semibold animate-pulse">IN DEBT: ${Math.abs(p.money).toLocaleString()}</span>}
                </motion.div>
              );
            })}
          </div>
          {isMyTurn && gameState?.phase === 'action' && buildableProps.length > 0 && (
            <div className="p-3 border-t border-[#c9a04e]/10">
              <p className="text-xs font-semibold text-white/60 uppercase tracking-wider mb-2">Build</p>
              <div className="space-y-1 max-h-24 overflow-y-auto">
                {buildableProps.slice(0, 4).map(pid => (
                  <button key={pid.spaceId} onClick={() => handleBuild(pid.spaceId)}
                    className="w-full text-left px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-white/80 flex items-center gap-2"
                  ><Home className="w-3 h-3 text-emerald-400" /> {pid.name}</button>
                ))}
              </div>
            </div>
          )}
          {!gameState?.finished && !isSpectator && (
            <div className="p-3 border-t border-[#c9a04e]/10">
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={() => setShowTrade(true)}
                className="w-full py-2.5 rounded-xl border border-[#c9a04e]/30 bg-[#c9a04e]/10 hover:bg-[#c9a04e]/20 text-[#c9a04e] text-sm font-semibold transition flex items-center justify-center gap-2"
              ><ArrowLeftRight className="w-4 h-4" /> Trade</motion.button>
              {myPlayer && (
                <div className="mt-2 space-y-0.5 max-h-28 overflow-y-auto">
                  {(myPlayer.jailFreeCards || 0) > 0 && (
                    <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-purple-500/10 text-[10px]">
                      <Shield className="w-2.5 h-2.5 text-purple-400 shrink-0" />
                      <span className="text-purple-300 truncate flex-1">Get Out of Jail Free</span>
                      <span className="text-purple-400/70 shrink-0">x{myPlayer.jailFreeCards}</span>
                    </div>
                  )}
                  {myPlayer.properties.map(prop => {
                    const sp = gameState?.spaces.find(s => s.id === prop.spaceId);
                    return (
                      <div key={prop.spaceId} className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/[0.04] text-[10px]">
                        {sp?.color && <div className="w-2 h-2 rounded-full shrink-0" style={{ background: sp.color }} />}
                        <span className="text-white/70 truncate flex-1">{sp?.name || `#${prop.spaceId}`}</span>
                        {prop.houses > 0 && <span className="text-emerald-400/70 shrink-0">{prop.houses === 4 ? 'H' : `${prop.houses}h`}</span>}
                      </div>
                    );
                  })}
                </div>
              )}
              {myPlayer && myPlayer.properties.length === 0 && (myPlayer.jailFreeCards || 0) === 0 && (
                <p className="text-[10px] text-white/25 text-center mt-1.5">No properties owned</p>
              )}
            </div>
          )}
          {myPlayer && (myPlayer.money || 0) < 0 && !myPlayer.bankrupt && !gameState?.finished && (() => {
            const hasSellableHouses = myPlayer.properties.some(p => {
              const sp = gameState?.spaces.find(s => s.id === p.spaceId);
              return p.houses > 0 && sp?.houseCost;
            });
            const hasMortgageableProps = myPlayer.properties.some(p => !p.mortgaged);
            const isStranded = !hasSellableHouses && !hasMortgageableProps;
            return (
              <div className="p-3 border-t border-red-500/30 bg-red-500/5">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
                  <p className="text-xs font-bold text-red-300">IN DEBT: ${Math.abs(myPlayer.money).toLocaleString()}</p>
                </div>
                {isStranded ? (
                  <>
                    <p className="text-[10px] text-red-300/60 mb-2">No properties or houses to sell. You must surrender.</p>
                    <button onClick={() => { if (confirm('You have no assets left. You will be eliminated from the game.')) getSocket().emit('declare-bankruptcy'); }}
                      className="w-full py-2 rounded-xl bg-red-600 text-white text-[11px] font-bold animate-pulse hover:bg-red-500 transition"
                    >Surrender Now</button>
                  </>
                ) : (
                  <>
                    <p className="text-[10px] text-red-300/60 mb-2">Sell houses, mortgage properties, or trade to recover before playing.</p>
                    <div className="space-y-1">
                      {myPlayer.properties.filter(p => {
                        const sp = gameState?.spaces.find(s => s.id === p.spaceId);
                        return p.houses > 0 && sp?.houseCost;
                      }).slice(0, 3).map(prop => {
                        const sp = gameState?.spaces.find(s => s.id === prop.spaceId);
                        const sellValue = Math.floor((sp?.houseCost || 0) * 0.5);
                        return (
                          <button key={prop.spaceId} onClick={() => getSocket().emit('sell-house', { spaceId: prop.spaceId })}
                            className="w-full text-left px-2 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-[10px] text-red-300 flex items-center gap-1.5"
                          >
                            <span className="truncate flex-1">{sp?.name}</span>
                             <span className="text-red-400/70 shrink-0">-{prop.houses === 4 ? 'Hotel' : `${prop.houses}h`}</span>
                            <span className="text-emerald-400 shrink-0">+${sellValue}</span>
                          </button>
                        );
                      })}
                      {myPlayer.properties.filter(p => !p.mortgaged).slice(0, 3).map(prop => {
                        const sp = gameState?.spaces.find(s => s.id === prop.spaceId);
                        const mortgageValue = Math.floor((sp?.price || 0) * 0.5);
                        return (
                          <button key={`mort-${prop.spaceId}`} onClick={() => getSocket().emit('mortgage', { spaceId: prop.spaceId })}
                            className="w-full text-left px-2 py-1 rounded-lg bg-orange-500/10 hover:bg-orange-500/20 text-[10px] text-orange-300 flex items-center gap-1.5"
                          >
                            <span className="truncate flex-1">{sp?.name}</span>
                            <span className="text-orange-400/70 shrink-0">Mortgage</span>
                            <span className="text-emerald-400 shrink-0">+${mortgageValue}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            );
          })()}
          {!gameState?.finished && myPlayer && !myPlayer.bankrupt && (myPlayer.money || 0) >= 0 && (
            <div className="p-3 border-t border-red-500/20">
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={() => { if (confirm('Are you sure you want to surrender? All your properties will be lost.')) getSocket().emit('declare-bankruptcy'); }}
                className="w-full py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-[11px] font-medium hover:bg-red-500/20 transition flex items-center justify-center gap-2"
              >Surrender</motion.button>
            </div>
          )}
        </div>
      </div>

      {/* ─── GAME LOG ─── */}
      <AnimatePresence>
        {showLog && (
          <motion.div initial={{ y: 200 }} animate={{ y: 0 }} exit={{ y: 200 }}
            className="absolute bottom-0 left-0 right-0 h-44 bg-[#0a0a1a]/95 backdrop-blur-xl border-t border-[#c9a04e]/10 z-30 overflow-y-auto p-4"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5 text-[#c9a04e]/70" />
                <h3 className="text-sm font-bold text-white">Game Log</h3>
              </div>
              <button onClick={() => setShowLog(false)} className="text-xs text-[#c9a04e]/50 hover:text-white">Close</button>
            </div>
            {gameLog.slice(-30).map((entry, i) => (
              <p key={i} className={`text-xs py-0.5 ${
                entry.type === 'buy' ? 'text-emerald-300' :
                entry.type === 'rent' ? 'text-red-300' :
                entry.type === 'dice' ? 'text-[#c9a04e]/80' :
                entry.type === 'land' ? 'text-white/60' :
                entry.type === 'tax' ? 'text-orange-300' :
                entry.type === 'winner' ? 'text-yellow-300 font-bold' :
                entry.type === 'turn' ? 'text-indigo-300 font-semibold' :
                entry.type === 'salary' ? 'text-emerald-400' :
                entry.type === 'bonus' ? 'text-emerald-300' :
                entry.type === 'hazak' ? 'text-purple-300' :
                entry.type === 'mohakim' ? 'text-rose-300' :
                entry.type === 'hazak-mohakim' ? 'text-amber-300' :
                entry.type === 'jail' ? 'text-orange-300' :
                'text-white/50'
              }`}>
                {entry.message}
              </p>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Trade offer modal */}
      <AnimatePresence>
        {showTrade && gameState && (
          <TradeModal
            gameState={gameState}
            myUserId={user?.id ?? ''}
            onClose={() => setShowTrade(false)}
          />
        )}
      </AnimatePresence>

      {/* Incoming trade panel */}
      <AnimatePresence>
        {incomingTrade && gameState && (
          <IncomingTradePanel
            trade={incomingTrade}
            gameState={gameState}
            onClose={() => setIncomingTrade(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
