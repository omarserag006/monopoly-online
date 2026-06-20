import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Users, Play, Check, Copy, Clock,
  Lock, Eye, Crown, User, X, Globe,
  Shield, DollarSign, Map, Gamepad2, Settings,
  Sun, Moon, Palette, Shapes
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { getSocket, connectSocket } from '../../utils/socket';
import { GameState, RoomData, PlayerInfo } from '../../types/game';
import { PREMIUM_TOKENS, TOKEN_LIST } from '../board/tokens';

const MAPS = [
  { id: 'egypt', name: 'Royal Egypt', icon: Globe, desc: 'EL SALAM & FAISAL reign supreme', color: 'from-amber-600 to-yellow-500', gradient: 'from-amber-900/40 to-yellow-900/40' },
  { id: 'extended-egypt', name: 'Extended Egypt', icon: Globe, desc: 'FAISAL · EL SALAM · Alexandria · Ainshams', color: 'from-[#008080] to-[#D2691E]', gradient: 'from-[#008080]/40 to-[#D2691E]/40' },
  { id: 'world', name: 'World Capitals', icon: Globe, desc: '60 global destinations', color: 'from-blue-600 to-cyan-500', gradient: 'from-blue-900/40 to-cyan-900/40' },
  { id: 'gcc', name: 'Gulf States', icon: Sun, desc: 'Oil economy & luxury', color: 'from-emerald-600 to-green-500', gradient: 'from-emerald-900/40 to-green-900/40' },
  { id: 'ancient', name: 'Ancient Egypt', icon: Moon, desc: 'Walk with Pharaohs', color: 'from-purple-600 to-pink-500', gradient: 'from-purple-900/40 to-pink-900/40' },
];

const COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#eab308', '#a855f7', '#f97316', '#ec4899', '#06b6d4', '#14b8a6', '#8b5cf6', '#f43f5e', '#84cc16', '#e879f9', '#0ea5e9', '#6366f1', '#f59e0b'];

export default function GameRoom() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, room, setRoom, setGameState } = useGameStore();
  const [players, setPlayers] = useState<PlayerInfo[]>([]);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [gameActive, setGameActive] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showTokenPicker, setShowTokenPicker] = useState(false);
  const [isSpectating, setIsSpectating] = useState(false);
  const [hasPickedAppearance, setHasPickedAppearance] = useState(false);

  const password = searchParams.get('password') || '';
  const currentPlayer = players.find(p => p.userId === user?.id);
  const isHost = user?.id === room?.hostId;
  const nonHostPlayers = players.filter(p => p.userId !== room?.hostId);
  const allReady = players.length >= 2 && nonHostPlayers.every(p => p.isReady);
  const mapData = MAPS.find(m => m.id === room?.settings?.mapId) || MAPS[0];
  const maxPlayers = room?.settings?.maxPlayers || 8;
  const startingCash = room?.settings?.startingCash || 1500;
  const passGoSalary = room?.settings?.passGoSalary || 200;
  const landingGoBonus = room?.settings?.landingGoBonus || 300;
  const freeParkingPool = room?.settings?.freeParkingPool !== false;
  const freeParkingSkipTurn = room?.settings?.freeParkingSkipTurn !== false;
  const jailRentEnabled = room?.settings?.jailRentEnabled !== false;
  const turnTimer = room?.settings?.turnTimer || 60;
  const hasPassword = !!(room as any)?.hasPassword;

  useEffect(() => {
    if (!user || !code) return;
    const socket = getSocket();
    if (!socket.connected) connectSocket();

    socket.on('room-joined', (data: { code: string; players: PlayerInfo[]; hostId: string; settings: any }) => {
      console.log('[GAME-ROOM] room-joined received:', { code: data.code, players: data.players.length, hostId: data.hostId });
      setRoom({ code: data.code, name: '', hostId: data.hostId, players: data.players, settings: data.settings });
      setPlayers(data.players);
      setError('');
      const me = data.players.find(p => p.userId === user?.id);
      if (me && !gameActive) {
        setShowColorPicker(true);
      }
    });

    socket.on('player-joined', (updatedPlayers: PlayerInfo[]) => {
      console.log('[GAME-ROOM] player-joined received:', updatedPlayers.length, 'players');
      setPlayers(updatedPlayers);
      if (room) setRoom({ ...room, players: updatedPlayers });
    });

    socket.on('players-update', (updatedPlayers: PlayerInfo[]) => {
      console.log('[GAME-ROOM] players-update received:', updatedPlayers.length, 'players');
      setPlayers(updatedPlayers);
      if (room) setRoom({ ...room, players: updatedPlayers });
    });

    socket.on('game-started', (state: GameState) => {
      console.log('[GAME-ROOM] game-started received');
      setGameState(state);
      setGameActive(true);
      navigate(`/game/${code}`);
    });

    socket.on('spectating', (data: { code: string; pendingJoin: boolean }) => {
      console.log('[GAME-ROOM] spectating received, pendingJoin:', data.pendingJoin);
      setIsSpectating(true);
      setGameActive(true);
    });

    socket.on('pending-players', (pending: any[]) => {
      console.log('[GAME-ROOM] pending-players received:', pending.length);
    });

    socket.on('error', (msg: string) => {
      console.log('[GAME-ROOM] error received:', msg);
      setError(msg);
    });

    console.log('[GAME-ROOM] Emitting join-room for code:', code, 'password:', password ? '***' : 'none');
    socket.emit('join-room', { code, password });

    return () => {
      socket.off('room-joined');
      socket.off('player-joined');
      socket.off('players-update');
      socket.off('game-started');
      socket.off('spectating');
      socket.off('pending-players');
      socket.off('error');
    };
  }, [user, code]);

  function startGame() {
    getSocket().emit('start-game');
  }

  function toggleReady() {
    getSocket().emit('toggle-ready');
  }

  function copyCode() {
    if (code) {
      navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-500/10 via-transparent to-transparent pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-2xl"
      >
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-purple-300/70 hover:text-white mb-4 sm:mb-6 transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          <span className="text-sm">Back to Lobby</span>
        </button>

        <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl shadow-purple-900/30">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/20 border border-purple-500/30">
                <Gamepad2 className="w-5 h-5 text-purple-300" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
                  Game Room
                  {hasPassword && (
                    <Lock className="w-4 h-4 text-amber-400" />
                  )}
                </h1>
                <p className="text-sm text-purple-300/60 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  {players.length}/{maxPlayers} players
                  {gameActive && <span className="ml-2 text-emerald-400">In Progress</span>}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={copyCode}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-sm"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-purple-300" />
                    <span className="text-purple-200 font-mono font-bold tracking-wider">{code}</span>
                  </>
                )}
              </motion.button>
            </div>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 text-sm flex items-center gap-2"
              >
                <X className="w-4 h-4 shrink-0" />
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
            {players.map((player, i) => {
              const name = player?.username || 'Player';
              const color = player?.color || '#4a9eff';
              const tokenIdx = (player as any)?.tokenIndex ?? i;
              const TokenComp = PREMIUM_TOKENS[tokenIdx % PREMIUM_TOKENS.length];
              return (
              <motion.div
                key={player?.userId || i}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.08 }}
                className="relative backdrop-blur-md bg-white/[0.04] border border-white/[0.06] rounded-xl p-4 overflow-hidden group"
              >
                <div
                  className="absolute inset-0 opacity-[0.04] rounded-xl transition-opacity group-hover:opacity-[0.08]"
                  style={{ background: color }}
                />
                <div className="relative flex items-center gap-3">
                  <div className="relative">
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold text-white shadow-lg cursor-pointer"
                      style={{ background: `linear-gradient(135deg, ${color}, ${color}dd)` }}
                      onClick={() => {
                        if (player?.userId === user?.id) {
                          setShowColorPicker(!showColorPicker);
                          setShowTokenPicker(false);
                        }
                      }}
                      title={player?.userId === user?.id ? 'Click to change color' : undefined}
                    >
                      <TokenComp size={20} />
                    </div>
                    <div
                      className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 border-[#0f001f] flex items-center justify-center transition-all duration-300 ${player?.isReady ? 'bg-emerald-500 scale-100' : 'bg-slate-600 scale-90'}`}
                    >
                      {player?.isReady ? (
                        <Check className="w-2.5 h-2.5 text-white" />
                      ) : (
                        <Clock className="w-2 h-2 text-slate-400" />
                      )}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="font-semibold text-sm text-white truncate">{name}</p>
                      {player?.userId === room?.hostId && (
                        <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <button
                        onClick={() => player?.userId === user?.id && setShowColorPicker(!showColorPicker)}
                        className="w-2 h-2 rounded-full shrink-0 transition-transform hover:scale-150"
                        style={{ background: color }}
                        title={player?.userId === user?.id ? 'Click to change color' : undefined}
                      />
                      <button
                        onClick={() => player?.userId === user?.id && setShowTokenPicker(!showTokenPicker)}
                        className="text-[10px] text-purple-300/50 hover:text-purple-300 transition-colors"
                        title={player?.userId === user?.id ? 'Click to change token' : undefined}
                      >
                        {TOKEN_LIST[tokenIdx % TOKEN_LIST.length]?.label || 'Token'}
                      </button>
                      <p className="text-xs text-purple-300/50">
                        {player?.userId === room?.hostId ? 'Host' : 'Player'}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
              );
            })}

            {Array.from({ length: Math.max(0, maxPlayers - players.length) }).map((_, i) => (
              <motion.div
                key={`empty-${i}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: (players.length + i) * 0.05 }}
                className="backdrop-blur-md bg-white/[0.02] border border-dashed border-white/[0.06] rounded-xl p-4 flex items-center justify-center"
              >
                <div className="text-center">
                  <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-1">
                    <User className="w-4 h-4 text-purple-400/40" />
                  </div>
                  <p className="text-xs text-purple-400/40">Open Slot</p>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="backdrop-blur-md bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 mb-6">
            <div className="flex items-center gap-2 mb-3">
              <Settings className="w-4 h-4 text-purple-300/60" />
              <span className="text-xs font-semibold uppercase tracking-wider text-purple-300/40">Room Settings</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="flex items-center gap-2 text-sm text-purple-300/70">
                <Map className="w-4 h-4 shrink-0" />
                <span className="truncate">{mapData.name}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-purple-300/70">
                <Users className="w-4 h-4 shrink-0" />
                <span>{players.length}/{maxPlayers}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-purple-300/70">
                <DollarSign className="w-4 h-4 shrink-0" />
                <span>${startingCash.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-purple-300/70">
                <Clock className="w-4 h-4 shrink-0" />
                <span>{turnTimer}s</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-purple-300/70">
                <DollarSign className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>GO: ${passGoSalary}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-purple-300/70">
                <DollarSign className="w-4 h-4 shrink-0 text-amber-400" />
                <span>Land GO: ${landingGoBonus}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-purple-300/70">
                <span className={`w-2 h-2 rounded-full shrink-0 ${freeParkingPool ? 'bg-emerald-400' : 'bg-white/20'}`} />
                <span>FP Pool: {freeParkingPool ? 'On' : 'Off'}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-purple-300/70">
                <span className={`w-2 h-2 rounded-full shrink-0 ${freeParkingSkipTurn ? 'bg-amber-400' : 'bg-white/20'}`} />
                <span>FP Skip: {freeParkingSkipTurn ? 'On' : 'Off'}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-purple-300/70">
                <span className={`w-2 h-2 rounded-full shrink-0 ${jailRentEnabled ? 'bg-emerald-400' : 'bg-white/20'}`} />
                <span>Jail Rent: {jailRentEnabled ? 'On' : 'Off'}</span>
              </div>
            </div>
          </div>

          <div className="backdrop-blur-md bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 mb-6">
            <div className="flex items-center gap-3">
              <div
                className={`w-14 h-9 rounded-lg bg-gradient-to-br ${mapData.gradient} flex items-center justify-center shadow-inner`}
              >
                <mapData.icon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white">{mapData.name}</p>
                <p className="text-xs text-purple-300/50 truncate">{mapData.desc}</p>
              </div>
              <div className={`w-1.5 h-1.5 rounded-full bg-gradient-to-r ${mapData.color}`} />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            {isSpectating ? (
              <>
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate(`/game/${code}`)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-semibold text-sm bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/30"
                >
                  <Eye className="w-4 h-4" />
                  Watch Game (Joining Next Round)
                </motion.button>
                <p className="text-xs text-center text-amber-400/70">
                  You will join the game when the current round ends.
                </p>
              </>
            ) : !gameActive ? (
              <>
                {isHost ? (
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    onClick={startGame}
                    disabled={!allReady}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-semibold text-sm transition-all ${
                      allReady
                        ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50'
                        : 'bg-white/5 text-purple-400/40 cursor-not-allowed'
                    }`}
                  >
                    <Play className="w-4 h-4" />
                    {allReady ? 'Start Game' : `${players.filter(p => p.isReady).length}/${players.length} Ready`}
                  </motion.button>
                ) : (
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    onClick={toggleReady}
                    className={`flex-1 flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-semibold text-sm transition-all ${
                      currentPlayer?.isReady
                        ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                        : 'bg-gradient-to-r from-purple-500 to-violet-600 text-white shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50'
                    }`}
                  >
                    {currentPlayer?.isReady ? (
                      <>
                        <Check className="w-4 h-4" />
                        Ready!
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        Toggle Ready
                      </>
                    )}
                  </motion.button>
                )}
              </>
            ) : (
              <motion.button
                whileTap={{ scale: 0.98 }}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-semibold text-sm bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/30"
              >
                <Eye className="w-4 h-4" />
                Spectate
              </motion.button>
            )}
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate('/')}
              className="flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-white/5 border border-white/10 text-purple-300/70 hover:text-white hover:bg-white/10 transition-colors text-sm font-medium"
            >
              <X className="w-4 h-4" />
              Leave
            </motion.button>
          </div>

          {isHost && !allReady && players.length >= 2 && (
            <p className="text-xs text-center text-amber-400/70 mt-3">
              Waiting for {nonHostPlayers.filter(p => !p.isReady).map(p => p.username).join(', ')} to ready up...
            </p>
          )}
          {isHost && players.length < 2 && (
            <p className="text-xs text-center text-purple-300/40 mt-3">
              Need at least 2 players to start
            </p>
          )}
        </div>
      </motion.div>

      {/* ── COLOR PICKER POPUP ── */}
      <AnimatePresence>
        {showColorPicker && !gameActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.85, opacity: 0, y: 30 }}
              transition={{ type: 'spring', damping: 20, stiffness: 300 }}
              className="bg-gradient-to-br from-[#1a0f2e] to-[#0f0a1f] border border-[#c9a04e]/30 rounded-2xl p-6 w-[90vw] max-w-md shadow-2xl shadow-[#c9a04e]/10"
            >
              <div className="text-center mb-5">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#c9a04e] to-[#e8c56c] flex items-center justify-center mx-auto mb-3">
                  <Palette className="w-7 h-7 text-[#0a0a1a]" />
                </div>
                <h2 className="text-lg font-bold text-white mb-1">Pick Your Color</h2>
                <p className="text-xs text-white/40">Choose a color for your player</p>
              </div>
              <div className="grid grid-cols-4 gap-3 mb-5">
                {COLORS.map((c) => {
                  const taken = players.some(p => p.color === c && p.userId !== user?.id);
                  const isCurrent = currentPlayer?.color === c;
                  return (
                    <button
                      key={c}
                      disabled={taken}
                      onClick={() => {
                        if (!taken) {
                          getSocket().emit('change-player-color', { color: c });
                          setShowColorPicker(false);
                          setShowTokenPicker(true);
                        }
                      }}
                      className={`w-full aspect-square rounded-xl border-2 transition-all flex items-center justify-center ${
                        taken ? 'opacity-20 cursor-not-allowed border-white/10' : isCurrent ? 'border-white/80 scale-105 shadow-lg' : 'border-white/20 hover:border-white/50 hover:scale-105 cursor-pointer'
                      }`}
                      style={{ background: c, boxShadow: isCurrent ? `0 0 16px ${c}66` : undefined }}
                    >
                      {isCurrent && <Check className="w-5 h-5 text-white drop-shadow" />}
                      {taken && !isCurrent && <X className="w-4 h-4 text-white/60" />}
                    </button>
                  );
                })}
              </div>
              {!players.some(p => p.color === currentPlayer?.color && p.userId !== user?.id) && currentPlayer?.color && (
                <button
                  onClick={() => { setShowColorPicker(false); setShowTokenPicker(true); }}
                  className="w-full py-2.5 rounded-xl bg-white/5 border border-white/10 text-white/50 text-sm hover:bg-white/10 transition-colors"
                >
                  Skip
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── TOKEN PICKER POPUP ── */}
      <AnimatePresence>
        {showTokenPicker && !gameActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.85, opacity: 0, y: 30 }}
              transition={{ type: 'spring', damping: 20, stiffness: 300 }}
              className="bg-gradient-to-br from-[#1a0f2e] to-[#0f0a1f] border border-[#c9a04e]/30 rounded-2xl p-6 w-[90vw] max-w-md shadow-2xl shadow-[#c9a04e]/10"
            >
              <div className="text-center mb-5">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#c9a04e] to-[#e8c56c] flex items-center justify-center mx-auto mb-3">
                  <Shapes className="w-7 h-7 text-[#0a0a1a]" />
                </div>
                <h2 className="text-lg font-bold text-white mb-1">Pick Your Token</h2>
                <p className="text-xs text-white/40">Choose how you appear on the board</p>
              </div>
              <div className="grid grid-cols-4 gap-3 mb-5">
                {TOKEN_LIST.map((t) => {
                  const isCurrent = (currentPlayer as any)?.tokenIndex === t.id;
                  const color = currentPlayer?.color || '#4a9eff';
                  const TIcon = PREMIUM_TOKENS[t.id % PREMIUM_TOKENS.length];
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        getSocket().emit('change-player-token', { tokenIndex: t.id });
                        setShowTokenPicker(false);
                        setHasPickedAppearance(true);
                      }}
                      className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all cursor-pointer ${
                        isCurrent ? 'border-[#c9a04e] bg-[#c9a04e]/10 scale-105 shadow-lg' : 'border-white/10 hover:border-white/30 hover:bg-white/5'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ color }}>
                        <TIcon size={24} />
                      </div>
                      <span className="text-[10px] text-white/60 font-medium">{t.label}</span>
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => { setShowTokenPicker(false); setHasPickedAppearance(true); }}
                className="w-full py-2.5 rounded-xl bg-white/5 border border-white/10 text-white/50 text-sm hover:bg-white/10 transition-colors"
              >
                Skip
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
