/**
 * TradeModal.tsx
 *
 * Full trading system for Royal Trade Egypt (and other maps).
 * Matches the game's dark gold aesthetic exactly.
 *
 * Features
 * ─────────
 * • Select a target player
 * • Add money from you → them and/or them → you
 * • Select properties from your side and/or their side
 * • Send offer → target sees an incoming trade panel to Accept / Decline
 * • Incoming trade also shows full breakdown
 *
 * Socket events emitted
 * ─────────────────────
 *   'trade-offer'   { toPlayerId, offeredMoney, requestedMoney, offeredProps, requestedProps }
 *   'trade-accept'  { tradeId }
 *   'trade-decline' { tradeId }
 *
 * Socket events consumed (add to your game-events handler)
 * ──────────────────────────────────────────────────────────
 *   e.type === 'trade-incoming'  → call setIncomingTrade(e.trade)
 *   e.type === 'trade-cancelled' → call setIncomingTrade(null)
 *   e.type === 'trade-result'    → toast + setIncomingTrade(null)
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowLeftRight, Banknote, Home, ChevronRight, Check, XCircle } from 'lucide-react';
import { getSocket } from '../../utils/socket';

/* ─── lightweight local types (match your game types) ─────────── */
interface SpaceInfo   { id: number; name: string; color?: string; price?: number; type?: string; }
interface PropInfo    { spaceId: number; houses: number; mortgaged: boolean; ownerId: string | null; }
interface PlayerProp  { spaceId: number; name: string; }

interface Player {
  id:         string;
  userId:     string;
  username:   string;
  color:      string;
  money:      number;
  properties: PlayerProp[];
  bankrupt?:  boolean;
}

interface GameState {
  players:    Player[];
  spaces:     SpaceInfo[];
  properties: PropInfo[];
}

export interface IncomingTrade {
  tradeId:        string;
  fromPlayerId:   string;
  fromUsername:   string;
  offeredMoney:   number;   /* they give you */
  requestedMoney: number;   /* they want from you */
  offeredProps:   number[]; /* spaceIds they give you */
  requestedProps: number[]; /* spaceIds they want from you */
}

/* ─── helpers ─────────────────────────────────────────────────── */
function PipBar({ houses }: { houses: number }) {
  if (houses === 0) return null;
  return (
    <div className="flex gap-[2px] ml-1">
      {houses === 4
        ? <div className="w-2 h-2 rounded-[2px] bg-red-400 border border-red-300/50" title="Hotel" />
        : Array.from({ length: houses }).map((_, i) => (
            <div key={i} className="w-1.5 h-1.5 rounded-[2px] bg-emerald-400" />
          ))
      }
    </div>
  );
}

function MoneyInput({ label, value, onChange, max }: {
  label: string; value: number; onChange: (v: number) => void; max: number;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[10px] text-white/50 uppercase tracking-widest">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="number"
          min={0}
          max={max}
          value={value || ''}
          placeholder="$0"
          onChange={e => onChange(Math.max(0, Math.min(max, Number(e.target.value) || 0)))}
          className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white font-bold placeholder:text-white/20 focus:outline-none focus:border-[#c9a04e]/60 focus:bg-white/8 transition"
        />
        <button
          onClick={() => onChange(max)}
          className="shrink-0 text-[10px] text-[#c9a04e]/70 hover:text-[#c9a04e] border border-[#c9a04e]/20 hover:border-[#c9a04e]/50 rounded-lg px-2 py-1.5 transition"
        >MAX</button>
      </div>
      <div className="text-[9px] text-white/30">balance: ${max.toLocaleString()}</div>
    </div>
  );
}

function PropToggle({ prop, space, selected, onToggle, disabled }: {
  prop: PropInfo; space?: SpaceInfo; selected: boolean; onToggle: () => void; disabled?: boolean;
}) {
  return (
    <button
      onClick={onToggle}
      disabled={disabled}
      className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl border transition-all text-left
        ${selected
          ? 'bg-[#c9a04e]/20 border-[#c9a04e]/60 shadow-sm shadow-[#c9a04e]/20'
          : 'bg-white/[0.04] border-white/[0.08] hover:bg-white/[0.08] hover:border-white/20'
        }
        ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}
      `}
    >
      {space?.color && (
        <div className="shrink-0 w-2 h-2 rounded-full" style={{ background: space.color, boxShadow: `0 0 6px ${space.color}88` }} />
      )}
      <span className="text-xs text-white/90 flex-1 truncate">{space?.name || `#${prop.spaceId}`}</span>
      <PipBar houses={prop.houses} />
      {space?.price && <span className="text-[10px] text-[#c9a04e]/70 shrink-0">${space.price.toLocaleString()}</span>}
      {prop.mortgaged && <span className="text-[9px] text-red-400 shrink-0">MORT</span>}
      <div className={`shrink-0 w-4 h-4 rounded-md border flex items-center justify-center transition-all
        ${selected ? 'bg-[#c9a04e] border-[#c9a04e]' : 'border-white/20'}`}>
        {selected && <Check className="w-2.5 h-2.5 text-[#0a0a1a]" strokeWidth={3} />}
      </div>
    </button>
  );
}

/* ─── incoming trade panel ────────────────────────────────────── */
export function IncomingTradePanel({
  trade,
  gameState,
  onClose,
}: {
  trade: IncomingTrade;
  gameState: GameState;
  onClose: () => void;
}) {
  const getSpace = (sid: number) => gameState.spaces.find(s => s.id === sid);

  function accept() {
    getSocket().emit('trade-accept', { tradeId: trade.tradeId });
    onClose();
  }
  function decline() {
    getSocket().emit('trade-decline', { tradeId: trade.tradeId });
    onClose();
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 24 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92, y: 24 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(5,5,16,0.75)', backdropFilter: 'blur(8px)' }}
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#c9a04e]/25 bg-[#0d0d20]/95 backdrop-blur-xl shadow-2xl shadow-black/60 overflow-hidden">
        {/* header */}
        <div className="px-5 py-4 border-b border-[#c9a04e]/15 flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#c9a04e]/15 border border-[#c9a04e]/30 flex items-center justify-center">
            <ArrowLeftRight className="w-4 h-4 text-[#c9a04e]" />
          </div>
          <div>
            <p className="text-sm font-bold text-white">Incoming Trade</p>
            <p className="text-[11px] text-[#c9a04e]/60">from {trade.fromUsername}</p>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* they offer */}
          <div>
            <p className="text-[10px] text-white/40 uppercase tracking-widest mb-2">They offer you</p>
            <div className="space-y-1">
              {trade.offeredMoney > 0 && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                  <Banknote className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-sm font-bold text-emerald-400">${trade.offeredMoney.toLocaleString()}</span>
                </div>
              )}
              {trade.offeredProps.map(sid => {
                const space = getSpace(sid);
                const prop = gameState.properties.find(p => p.spaceId === sid);
                return (
                  <div key={sid} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10">
                    {space?.color && <div className="w-2 h-2 rounded-full shrink-0" style={{ background: space.color }} />}
                    <span className="text-xs text-white/90 flex-1 truncate">{space?.name || `#${sid}`}</span>
                    {prop && <PipBar houses={prop.houses} />}
                    {space?.price && <span className="text-[10px] text-[#c9a04e]/60">${space.price.toLocaleString()}</span>}
                  </div>
                );
              })}
              {trade.offeredMoney === 0 && trade.offeredProps.length === 0 && (
                <p className="text-xs text-white/30 px-3">Nothing</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex-1 h-px bg-[#c9a04e]/10" />
            <ChevronRight className="w-3.5 h-3.5 text-[#c9a04e]/30 rotate-90" />
            <div className="flex-1 h-px bg-[#c9a04e]/10" />
          </div>

          {/* they request */}
          <div>
            <p className="text-[10px] text-white/40 uppercase tracking-widest mb-2">In exchange for</p>
            <div className="space-y-1">
              {trade.requestedMoney > 0 && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/20">
                  <Banknote className="w-3.5 h-3.5 text-red-400" />
                  <span className="text-sm font-bold text-red-400">${trade.requestedMoney.toLocaleString()}</span>
                </div>
              )}
              {trade.requestedProps.map(sid => {
                const space = getSpace(sid);
                const prop = gameState.properties.find(p => p.spaceId === sid);
                return (
                  <div key={sid} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10">
                    {space?.color && <div className="w-2 h-2 rounded-full shrink-0" style={{ background: space.color }} />}
                    <span className="text-xs text-white/90 flex-1 truncate">{space?.name || `#${sid}`}</span>
                    {prop && <PipBar houses={prop.houses} />}
                    {space?.price && <span className="text-[10px] text-[#c9a04e]/60">${space.price.toLocaleString()}</span>}
                  </div>
                );
              })}
              {trade.requestedMoney === 0 && trade.requestedProps.length === 0 && (
                <p className="text-xs text-white/30 px-3">Nothing</p>
              )}
            </div>
          </div>
        </div>

        {/* actions */}
        <div className="px-5 pb-5 flex gap-3">
          <button
            onClick={decline}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-sm font-semibold transition"
          >
            <XCircle className="w-4 h-4" /> Decline
          </button>
          <button
            onClick={accept}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-[#c9a04e] to-[#e8c56c] hover:brightness-110 text-[#0a0a1a] text-sm font-bold transition shadow-lg shadow-[#c9a04e]/25"
          >
            <Check className="w-4 h-4" /> Accept
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* ─── main trade modal ────────────────────────────────────────── */
export interface TradeModalProps {
  gameState:  GameState;
  myUserId:   string;
  onClose:    () => void;
}

type TradeStep = 'player' | 'build' | 'confirm';

export default function TradeModal({ gameState, myUserId, onClose }: TradeModalProps) {
  const myPlayer = gameState.players.find(p => p.userId === myUserId)!;

  // step
  const [step, setStep] = useState<TradeStep>('player');

  // target
  const [targetId, setTargetId] = useState<string | null>(null);
  const targetPlayer = gameState.players.find(p => p.id === targetId) ?? null;

  // offer sides
  const [myMoney,    setMyMoney]    = useState(0);
  const [theirMoney, setTheirMoney] = useState(0);
  const [myProps,    setMyProps]    = useState<Set<number>>(new Set());
  const [theirProps, setTheirProps] = useState<Set<number>>(new Set());

  // derived property lists
  const myPropDetails = useMemo(
    () => (myPlayer?.properties ?? [])
      .map(pp => gameState.properties.find(p => p.spaceId === pp.spaceId))
      .filter(Boolean) as PropInfo[],
    [myPlayer, gameState.properties],
  );
  const theirPropDetails = useMemo(
    () => !targetPlayer ? [] :
      (targetPlayer.properties ?? [])
        .map(pp => gameState.properties.find(p => p.spaceId === pp.spaceId))
        .filter(Boolean) as PropInfo[],
    [targetPlayer, gameState.properties],
  );

  const getSpace = (sid: number) => gameState.spaces.find(s => s.id === sid);

  function toggleMyProp(sid: number) {
    setMyProps(prev => { const n = new Set(prev); n.has(sid) ? n.delete(sid) : n.add(sid); return n; });
  }
  function toggleTheirProp(sid: number) {
    setTheirProps(prev => { const n = new Set(prev); n.has(sid) ? n.delete(sid) : n.add(sid); return n; });
  }

  const isValid = targetId && (myMoney > 0 || theirMoney > 0 || myProps.size > 0 || theirProps.size > 0);

  function sendOffer() {
    if (!isValid) return;
    getSocket().emit('trade-offer', {
      toPlayerId:     targetId,
      offeredMoney:   myMoney,
      requestedMoney: theirMoney,
      offeredProps:   Array.from(myProps),
      requestedProps: Array.from(theirProps),
    });
    onClose();
  }

  const otherPlayers = gameState.players.filter(p => p.userId !== myUserId && !p.bankrupt);

  /* ─── backdrop ── */
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      style={{ background: 'rgba(5,5,16,0.80)', backdropFilter: 'blur(10px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ scale: 0.90, y: 32 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.90, y: 32 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-[#c9a04e]/25 bg-[#0d0d20]/97 backdrop-blur-xl shadow-2xl shadow-black/70 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* ── header ── */}
        <div className="px-5 py-4 border-b border-[#c9a04e]/15 flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#c9a04e]/20 to-[#c9a04e]/5 border border-[#c9a04e]/30 flex items-center justify-center">
            <ArrowLeftRight className="w-4.5 h-4.5 text-[#c9a04e]" />
          </div>
          <div className="flex-1">
            <p className="text-base font-bold text-white tracking-tight">Trade</p>
            <p className="text-[11px] text-[#c9a04e]/50">
              {step === 'player' && 'Choose a player'}
              {step === 'build'  && `Building offer with ${targetPlayer?.username}`}
              {step === 'confirm' && 'Review & send'}
            </p>
          </div>
          {/* step dots */}
          <div className="flex items-center gap-1.5 mr-2">
            {(['player', 'build', 'confirm'] as TradeStep[]).map((s, i) => (
              <div key={s} className={`rounded-full transition-all duration-300
                ${step === s
                  ? 'w-4 h-1.5 bg-[#c9a04e]'
                  : i < (['player','build','confirm'] as TradeStep[]).indexOf(step)
                    ? 'w-1.5 h-1.5 bg-[#c9a04e]/50'
                    : 'w-1.5 h-1.5 bg-white/15'
                }`}
              />
            ))}
          </div>
          <button onClick={onClose} className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center transition">
            <X className="w-3.5 h-3.5 text-white/60" />
          </button>
        </div>

        {/* ── step: player select ── */}
        <AnimatePresence mode="wait">
          {step === 'player' && (
            <motion.div key="player" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="flex-1 overflow-y-auto p-5 space-y-3"
            >
              <p className="text-xs text-white/40 uppercase tracking-widest mb-1">Select who to trade with</p>
              {otherPlayers.length === 0 && (
                <p className="text-sm text-white/30 text-center py-8">No other active players to trade with.</p>
              )}
              {otherPlayers.map(p => (
                <button key={p.id} onClick={() => { setTargetId(p.id); setStep('build'); }}
                  className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] hover:border-[#c9a04e]/40 transition-all group"
                >
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold text-base"
                    style={{ background: `${p.color}22`, border: `2px solid ${p.color}55`, color: p.color }}
                  >
                    {p.username[0].toUpperCase()}
                  </div>
                  <div className="flex-1 text-left">
                    <p className="text-sm font-semibold text-white group-hover:text-[#c9a04e] transition">{p.username}</p>
                    <p className="text-[11px] text-white/40">${p.money.toLocaleString()} · {p.properties.length} propert{p.properties.length === 1 ? 'y' : 'ies'}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-white/20 group-hover:text-[#c9a04e]/60 transition" />
                </button>
              ))}
            </motion.div>
          )}

          {/* ── step: build offer ── */}
          {step === 'build' && targetPlayer && (
            <motion.div key="build" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
              className="flex-1 overflow-y-auto"
            >
              <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
                {/* ── YOU offer ── */}
                <div className="p-4 space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold"
                      style={{ background: `${myPlayer.color}30`, color: myPlayer.color }}
                    >
                      {myPlayer.username[0].toUpperCase()}
                    </div>
                    <p className="text-xs font-semibold text-white/70">You offer</p>
                  </div>

                  {/* money */}
                  <MoneyInput label="Cash" value={myMoney} onChange={setMyMoney} max={myPlayer.money} />

                  {/* properties */}
                  {myPropDetails.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] text-white/40 uppercase tracking-widest">Your properties</p>
                      <div className="space-y-1 max-h-52 overflow-y-auto pr-0.5">
                        {myPropDetails.map(prop => (
                          <PropToggle
                            key={prop.spaceId}
                            prop={prop}
                            space={getSpace(prop.spaceId)}
                            selected={myProps.has(prop.spaceId)}
                            onToggle={() => toggleMyProp(prop.spaceId)}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                  {myPropDetails.length === 0 && (
                    <p className="text-xs text-white/25 text-center py-3">No properties owned</p>
                  )}
                </div>

                {/* ── THEY offer ── */}
                <div className="p-4 space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold"
                      style={{ background: `${targetPlayer.color}30`, color: targetPlayer.color }}
                    >
                      {targetPlayer.username[0].toUpperCase()}
                    </div>
                    <p className="text-xs font-semibold text-white/70">You request</p>
                  </div>

                  {/* money */}
                  <MoneyInput label="Cash" value={theirMoney} onChange={setTheirMoney} max={targetPlayer.money} />

                  {/* properties */}
                  {theirPropDetails.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] text-white/40 uppercase tracking-widest">{targetPlayer.username}'s properties</p>
                      <div className="space-y-1 max-h-52 overflow-y-auto pr-0.5">
                        {theirPropDetails.map(prop => (
                          <PropToggle
                            key={prop.spaceId}
                            prop={prop}
                            space={getSpace(prop.spaceId)}
                            selected={theirProps.has(prop.spaceId)}
                            onToggle={() => toggleTheirProp(prop.spaceId)}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                  {theirPropDetails.length === 0 && (
                    <p className="text-xs text-white/25 text-center py-3">No properties owned</p>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* ── step: confirm ── */}
          {step === 'confirm' && targetPlayer && (
            <motion.div key="confirm" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
              className="flex-1 overflow-y-auto p-5 space-y-4"
            >
              <p className="text-xs text-white/40 uppercase tracking-widest">Trade summary</p>

              <div className="grid grid-cols-2 gap-3">
                {/* you give */}
                <div className="rounded-xl border border-[#c9a04e]/15 bg-[#c9a04e]/5 p-3 space-y-2">
                  <p className="text-[10px] text-[#c9a04e]/60 font-semibold uppercase tracking-widest">You give</p>
                  {myMoney > 0 && (
                    <div className="flex items-center gap-1.5">
                      <Banknote className="w-3 h-3 text-emerald-400" />
                      <span className="text-sm font-bold text-white">${myMoney.toLocaleString()}</span>
                    </div>
                  )}
                  {Array.from(myProps).map(sid => {
                    const space = getSpace(sid);
                    return (
                      <div key={sid} className="flex items-center gap-1.5">
                        {space?.color && <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: space.color }} />}
                        <span className="text-xs text-white/80 truncate">{space?.name || `#${sid}`}</span>
                      </div>
                    );
                  })}
                  {myMoney === 0 && myProps.size === 0 && (
                    <p className="text-xs text-white/25">Nothing</p>
                  )}
                </div>

                {/* you get */}
                <div className="rounded-xl border border-emerald-500/15 bg-emerald-500/5 p-3 space-y-2">
                  <p className="text-[10px] text-emerald-400/60 font-semibold uppercase tracking-widest">You get</p>
                  {theirMoney > 0 && (
                    <div className="flex items-center gap-1.5">
                      <Banknote className="w-3 h-3 text-emerald-400" />
                      <span className="text-sm font-bold text-white">${theirMoney.toLocaleString()}</span>
                    </div>
                  )}
                  {Array.from(theirProps).map(sid => {
                    const space = getSpace(sid);
                    return (
                      <div key={sid} className="flex items-center gap-1.5">
                        {space?.color && <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: space.color }} />}
                        <span className="text-xs text-white/80 truncate">{space?.name || `#${sid}`}</span>
                      </div>
                    );
                  })}
                  {theirMoney === 0 && theirProps.size === 0 && (
                    <p className="text-xs text-white/25">Nothing</p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3 flex items-center gap-2">
                <div className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0"
                  style={{ background: `${targetPlayer.color}30`, color: targetPlayer.color }}
                >{targetPlayer.username[0].toUpperCase()}</div>
                <p className="text-xs text-white/50">
                  This offer will be sent to <span className="text-white/80 font-semibold">{targetPlayer.username}</span> to accept or decline.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── footer nav ── */}
        <div className="px-5 py-4 border-t border-[#c9a04e]/10 flex items-center gap-3 shrink-0">
          {step !== 'player' && (
            <button
              onClick={() => setStep(step === 'confirm' ? 'build' : 'player')}
              className="px-4 py-2.5 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-sm text-white/60 hover:text-white transition"
            >← Back</button>
          )}
          <div className="flex-1" />
          {step === 'build' && (
            <button
              onClick={() => setStep('confirm')}
              disabled={!isValid}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition flex items-center gap-2
                ${isValid
                  ? 'bg-gradient-to-r from-[#c9a04e] to-[#e8c56c] text-[#0a0a1a] hover:brightness-110 shadow-lg shadow-[#c9a04e]/20'
                  : 'bg-white/5 text-white/30 cursor-not-allowed border border-white/10'
                }`}
            >Review offer <ChevronRight className="w-4 h-4" /></button>
          )}
          {step === 'confirm' && (
            <button
              onClick={sendOffer}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#c9a04e] to-[#e8c56c] hover:brightness-110 text-[#0a0a1a] text-sm font-bold transition shadow-lg shadow-[#c9a04e]/25 flex items-center gap-2"
            >
              <ArrowLeftRight className="w-4 h-4" /> Send Offer
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
