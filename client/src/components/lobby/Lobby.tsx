import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Dice5, Users, Plus, LogOut, Trophy, Sword,
  Sparkles, Key, Crown, Coins,
  Search, RefreshCw, Star, Building2,
  History, UserCheck, Lock, X, Eye,
  Globe, Sun, Moon
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { getSocket, connectSocket } from '../../utils/socket';

interface PublicRoom {
  code: string;
  name: string;
  playerCount: number;
  spectatorCount?: number;
  hasPassword: boolean;
  hasGame?: boolean;
}

const MAPS = [
  { id: 'egypt', name: 'Royal Egypt', icon: Globe, desc: 'EL SALAM & FAISAL reign supreme', color: 'from-amber-600 to-yellow-500', gradient: 'from-amber-900/40 to-yellow-900/40' },
  { id: 'extended-egypt', name: 'Extended Egypt', icon: Globe, desc: 'FAISAL · EL SALAM · Alexandria · Ainshams', color: 'from-[#008080] to-[#D2691E]', gradient: 'from-[#008080]/40 to-[#D2691E]/40' },
  { id: 'world', name: 'World Capitals', icon: Globe, desc: '60 global destinations', color: 'from-blue-600 to-cyan-500', gradient: 'from-blue-900/40 to-cyan-900/40' },
  { id: 'gcc', name: 'Gulf States', icon: Sun, desc: 'Oil economy & luxury', color: 'from-emerald-600 to-green-500', gradient: 'from-emerald-900/40 to-green-900/40' },
  { id: 'ancient', name: 'Ancient Egypt', icon: Moon, desc: 'Walk with Pharaohs', color: 'from-purple-600 to-pink-500', gradient: 'from-purple-900/40 to-pink-900/40' },
];

const LEVEL_NAMES = ['Novice', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Elite', 'Legend', 'Mythic', 'Royal'];

const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

const fadeLeft = {
  hidden: { opacity: 0, x: -20 },
  show: { opacity: 1, x: 0 },
};

const roomItem = {
  hidden: { opacity: 0, x: -10 },
  show: { opacity: 1, x: 0 }
};

export default function Lobby() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, setUser } = useGameStore();
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [roomPassword, setRoomPassword] = useState('');
  const [joinPassword, setJoinPassword] = useState('');
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showJoinByCode, setShowJoinByCode] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [pendingJoinCode, setPendingJoinCode] = useState('');
  const [selectedMap, setSelectedMap] = useState('egypt');
  const [search, setSearch] = useState('');
  const [auctionTimer, setAuctionTimer] = useState(4);
  const [startingCash, setStartingCash] = useState(1500);
  const [passGoSalary, setPassGoSalary] = useState(200);
  const [landingGoBonus, setLandingGoBonus] = useState(300);
  const [startingCashText, setStartingCashText] = useState('1500');
  const [passGoSalaryText, setPassGoSalaryText] = useState('200');
  const [landingGoBonusText, setLandingGoBonusText] = useState('300');
  const [freeParkingPool, setFreeParkingPool] = useState(true);
  const [freeParkingSkipTurn, setFreeParkingSkipTurn] = useState(true);
  const [jailRentEnabled, setJailRentEnabled] = useState(true);
  const [error, setError] = useState('');
  const [profile, setProfile] = useState<any>(null);
  const [sortBy, setSortBy] = useState<'name' | 'players'>('players');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchRooms();
    fetchProfile();
    const socket = connectSocket();
    const rejoinLobby = () => socket.emit('join-lobby', { userId: user?.id, username: user?.username });
    rejoinLobby();
    socket.on('connect', rejoinLobby);
    const interval = setInterval(fetchRooms, 5000);
    return () => { clearInterval(interval); socket.off('connect', rejoinLobby); };
  }, []);

  async function fetchRooms() {
    setRefreshing(true);
    try {
      const res = await fetch('/api/rooms', {
        headers: { Authorization: 'Bearer ' + user?.token },
      });
      if (res.ok) setRooms(await res.json());
    } catch {}
    setRefreshing(false);
  }

  async function fetchProfile() {
    try {
      const res = await fetch('/api/profile', {
        headers: { Authorization: 'Bearer ' + user?.token },
      });
      if (res.ok) setProfile(await res.json());
    } catch {}
  }

  async function createRoom() {
    setError('');
    try {
      const res = await fetch('/api/rooms/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + user?.token },
        body: JSON.stringify({
          name: roomName || (user?.username + "'s Room"),
          password: roomPassword || undefined,
          settings: {
            mapId: selectedMap,
            auctionTimerDuration: auctionTimer,
            startingCash,
            passGoSalary,
            landingGoBonus,
            freeParkingPool,
            freeParkingSkipTurn,
            jailRentEnabled,
          },
        }),
      });
      const data = await res.json();
      if (res.ok) navigate('/room/' + data.code);
      else setError(data.error);
    } catch { setError('Failed to create room'); }
  }

  function joinRoom(code: string) {
    navigate('/room/' + code.toUpperCase());
  }

  function tryJoinRoom(code: string) {
    const room = rooms.find(r => r.code === code.toUpperCase());
    if (room?.hasPassword) {
      setPendingJoinCode(code.toUpperCase());
      setJoinPassword('');
      setShowJoinModal(true);
    } else {
      joinRoom(code);
    }
  }

  function joinWithPassword() {
    navigate('/room/' + pendingJoinCode + '?password=' + encodeURIComponent(joinPassword));
  }

  function handleLogout() {
    localStorage.clear();
    setUser(null);
  }

  const level = profile?.level || 1;
  const levelName = LEVEL_NAMES[Math.min(level - 1, LEVEL_NAMES.length - 1)];
  const xpProgress = profile ? ((profile.xpInCurrent || 0) / (profile.xpForNextLevel || 1)) * 100 : 0;
  const filteredRooms = rooms.filter(r => r.name.toLowerCase().includes(search.toLowerCase()));
  const sortedRooms = [...filteredRooms].sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    return b.playerCount - a.playerCount;
  });

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950">
      {/* Animated background blur circles */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <motion.div
          animate={{ x: [0, 60, -30, 0], y: [0, -40, 60, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-purple-500/20 blur-[120px]"
        />
        <motion.div
          animate={{ x: [0, -50, 40, 0], y: [0, 50, -30, 0] }}
          transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
          className="absolute -bottom-40 -right-32 h-[30rem] w-[30rem] rounded-full bg-indigo-500/15 blur-[120px]"
        />
        <motion.div
          animate={{ x: [0, 30, -60, 0], y: [0, -60, 30, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
          className="absolute left-1/3 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-pink-500/10 blur-[120px]"
        />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-6">
        {/* Header */}
        <motion.div initial="hidden" animate="show" variants={stagger} className="mb-8">
          <motion.div variants={fadeUp} className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xl">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 shadow-lg">
                  <Crown className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white">Royal Trade</h1>
                  <p className="text-xs text-white/50">Multiplayer Monopoly</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="hidden items-center gap-3 sm:flex">
                <div className="flex flex-col items-end">
                  <span className="text-sm font-medium text-white">Level {level}</span>
                  <span className="text-xs text-amber-400">{levelName}</span>
                </div>
                <div className="relative h-8 w-8 overflow-hidden rounded-full border-2 border-amber-400/50">
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-amber-400 to-amber-600 text-sm font-bold text-white">
                    {user?.username?.charAt(0).toUpperCase() || 'U'}
                  </div>
                </div>
              </div>
              <div className="h-8 w-32 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: xpProgress + '%' }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300 shadow-inner"
                />
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-white/60 transition-colors hover:border-red-500/50 hover:text-red-400"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </motion.div>
        </motion.div>

        {/* Main grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Sidebar */}
          <motion.div initial="hidden" animate="show" variants={stagger} className="space-y-4 lg:col-span-3">
            {/* Profile Card */}
            <motion.div variants={fadeLeft} className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-xl">
              <div className="flex flex-col items-center text-center">
                <div className="mb-3 h-16 w-16 overflow-hidden rounded-full border-2 border-amber-400/50">
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-amber-400 to-amber-600 text-2xl font-bold text-white">
                    {user?.username?.charAt(0).toUpperCase() || 'U'}
                  </div>
                </div>
                <h2 className="text-lg font-semibold text-white">{user?.username || 'Player'}</h2>
                <div className="mb-2 mt-1 inline-block rounded-full bg-amber-500/20 px-3 py-0.5 text-xs font-medium text-amber-400">
                  {levelName}
                </div>
                <p className="text-xs text-white/40">Level {level}</p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/5 p-3 text-center">
                  <Trophy className="mx-auto mb-1 h-4 w-4 text-amber-400" />
                  <p className="text-sm font-bold text-white">{profile?.statistics?.wins || 0}</p>
                  <p className="text-[10px] text-white/40">Wins</p>
                </div>
                <div className="rounded-xl bg-white/5 p-3 text-center">
                  <Sword className="mx-auto mb-1 h-4 w-4 text-purple-400" />
                  <p className="text-sm font-bold text-white">{profile?.statistics?.gamesPlayed || 0}</p>
                  <p className="text-[10px] text-white/40">Games</p>
                </div>
                <div className="rounded-xl bg-white/5 p-3 text-center">
                  <Star className="mx-auto mb-1 h-4 w-4 text-cyan-400" />
                  <p className="text-sm font-bold text-white">{profile?.xp || 0}</p>
                  <p className="text-[10px] text-white/40">XP</p>
                </div>
                <div className="rounded-xl bg-white/5 p-3 text-center">
                  <Coins className="mx-auto mb-1 h-4 w-4 text-yellow-400" />
                  <p className="text-sm font-bold text-white">{profile?.coins || 0}</p>
                  <p className="text-[10px] text-white/40">Coins</p>
                </div>
              </div>
            </motion.div>

            {/* Friends List Placeholder */}
            <motion.div variants={fadeLeft} className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xl">
              <div className="mb-3 flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-purple-400" />
                <h3 className="text-sm font-semibold text-white">Friends</h3>
              </div>
              <div className="space-y-2">
                {[
                  { name: 'MonopolyKing', online: true },
                  { name: 'TradeMaster', online: true },
                  { name: 'DesertLord', online: false },
                ].map((f) => (
                  <div key={f.name} className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2">
                    <div className="relative h-7 w-7 flex-shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-purple-500 to-pink-500">
                      <div className="flex h-full w-full items-center justify-center text-xs font-bold text-white">
                        {f.name.charAt(0)}
                      </div>
                      {f.online && (
                        <div className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-purple-950 bg-green-400" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-white">{f.name}</p>
                      <p className="text-[10px] text-white/40">{f.online ? 'Online' : 'Offline'}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>

          {/* Center Column */}
          <motion.div initial="hidden" animate="show" variants={stagger} className="space-y-6 lg:col-span-6">
            {/* Quick Actions */}
            <motion.div variants={fadeUp} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setShowCreate(true)}
                className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-purple-600/30 to-purple-800/30 p-4 backdrop-blur-xl transition-colors hover:border-purple-400/50"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                <Plus className="relative mb-1 h-6 w-6 text-purple-400" />
                <p className="relative text-sm font-semibold text-white">Create Room</p>
                <p className="relative text-[10px] text-white/40">Host a new game</p>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => { setJoinCode(''); setShowJoinByCode(true); }}
                className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-blue-600/30 to-blue-800/30 p-4 backdrop-blur-xl transition-colors hover:border-blue-400/50"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                <Users className="relative mb-1 h-6 w-6 text-blue-400" />
                <p className="relative text-sm font-semibold text-white">Join Room</p>
                <p className="relative text-[10px] text-white/40">Enter a code</p>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  const available = sortedRooms.find(r => !r.hasPassword && !r.hasGame && r.playerCount < 8);
                  if (available) navigate('/room/' + available.code);
                  else setError('No available rooms. Create one instead!');
                }}
                className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-amber-600/30 to-orange-800/30 p-4 backdrop-blur-xl transition-colors hover:border-amber-400/50"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                <Dice5 className="relative mb-1 h-6 w-6 text-amber-400" />
                <p className="relative text-sm font-semibold text-white">Quick Play</p>
                <p className="relative text-[10px] text-white/40">Find a match</p>
              </motion.button>
            </motion.div>

            {/* Featured Maps */}
            <motion.div variants={fadeUp}>
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-purple-400" />
                  <h3 className="text-sm font-semibold text-white">Featured Maps</h3>
                </div>
                <button className="text-xs text-purple-400 transition-colors hover:text-purple-300">View All</button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {MAPS.map((map) => (
                  <motion.div
                    key={map.id}
                    whileHover={{ scale: 1.02, y: -2 }}
                    className="group relative cursor-pointer overflow-hidden rounded-2xl border border-white/10"
                  >
                    <div className={'absolute inset-0 bg-gradient-to-br ' + map.gradient} />
                    <div className="relative p-4">
                      <div className="mb-2 flex items-center justify-between">
                        <span className={'inline-block rounded-lg bg-gradient-to-r ' + map.color + ' px-2 py-1 text-xs font-bold text-white shadow-lg'}>
                          <map.icon className="w-6 h-6" />
                        </span>
                        <Sparkles className="h-4 w-4 text-white/30" />
                      </div>
                      <h4 className="text-sm font-semibold text-white">{map.name}</h4>
                      <p className="mt-0.5 text-[10px] leading-tight text-white/50">{map.desc}</p>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Room Browser */}
            <motion.div variants={fadeUp} className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl">
              <div className="border-b border-white/10 p-4">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
                    <input
                      type="text"
                      placeholder="Search rooms..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 pl-10 pr-4 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-purple-500/50 focus:bg-white/10"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setSortBy('players')}
                      className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                        sortBy === 'players'
                          ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                          : 'text-white/40 hover:text-white/60 border border-transparent'
                      }`}
                    >
                      <Users className="h-3 w-3" />
                      <span className="hidden sm:inline">Players</span>
                    </button>
                    <button
                      onClick={() => setSortBy('name')}
                      className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                        sortBy === 'name'
                          ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                          : 'text-white/40 hover:text-white/60 border border-transparent'
                      }`}
                    >
                      A-Z
                    </button>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={fetchRooms}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white/50 transition-colors hover:border-purple-400/50 hover:text-purple-400"
                  >
                    <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                  </motion.button>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    onClick={() => {
                      const available = sortedRooms.find(r => !r.hasPassword && !r.hasGame);
                      if (available) tryJoinRoom(available.code);
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-purple-600/40 to-purple-800/40 border border-purple-500/30 px-3 py-1.5 text-xs font-medium text-purple-300 transition-colors hover:from-purple-600/60 hover:to-purple-800/60"
                  >
                    <Dice5 className="h-3 w-3" />
                    Quick Join
                  </button>
                  <div className="text-xs text-white/30">
                    {sortedRooms.length} room{sortedRooms.length !== 1 ? 's' : ''}
                  </div>
                </div>
              </div>
              <div className="max-h-[320px] space-y-1 overflow-y-auto p-2">
                <motion.div
                  initial="hidden"
                  animate="show"
                  variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04 } } }}
                >
                  <AnimatePresence mode="popLayout">
                    {sortedRooms.length === 0 ? (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex flex-col items-center py-8 text-center"
                      >
                        <Dice5 className="mb-2 h-8 w-8 text-white/20" />
                        <p className="text-sm text-white/40">No rooms found</p>
                        <p className="text-xs text-white/20">Create one or refresh the list</p>
                      </motion.div>
                    ) : (
                      sortedRooms.map((room) => (
                        <motion.div
                          key={room.code}
                          layout
                          variants={roomItem}
                          exit={{ opacity: 0, y: 10 }}
                          whileHover={{ scale: 1.02 }}
                          onClick={() => tryJoinRoom(room.code)}
                          className="flex cursor-pointer items-center gap-4 rounded-xl border border-white/5 px-4 py-3 transition-colors hover:border-purple-500/30 hover:bg-white/5"
                        >
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600/30 to-purple-800/30">
                            <Sword className="h-4 w-4 text-purple-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="truncate text-sm font-bold bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">{room.name}</p>
                              {room.hasPassword && (
                                <div className="flex items-center gap-1 rounded-md bg-amber-500/15 px-1.5 py-0.5">
                                  <Lock className="h-3.5 w-3.5 text-amber-400" />
                                </div>
                              )}
                              {room.hasGame && (
                                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                                  Spectating
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-white/30">Code: {room.code}</p>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-white/50">
                            <div className="flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              <span>{room.playerCount}</span>
                            </div>
                            {(room.spectatorCount ?? 0) > 0 && (
                              <div className="flex items-center gap-1">
                                <Eye className="h-3 w-3" />
                                <span>{room.spectatorCount}</span>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      ))
                    )}
                  </AnimatePresence>
                </motion.div>
              </div>
            </motion.div>
          </motion.div>

          {/* Right Sidebar */}
          <motion.div initial="hidden" animate="show" variants={stagger} className="space-y-4 lg:col-span-3">
            {/* Match History Placeholder */}
            <motion.div variants={fadeLeft} className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xl">
              <div className="mb-3 flex items-center gap-2">
                <History className="h-4 w-4 text-purple-400" />
                <h3 className="text-sm font-semibold text-white">Recent Matches</h3>
              </div>
              <div className="space-y-2">
                {[
                  { map: 'Royal Egypt', result: 'Win', icon: Globe },
                  { map: 'World Capitals', result: 'Loss', icon: Globe },
                  { map: 'Gulf States', result: 'Win', icon: Sun },
                ].map((m, i) => (
                  <div key={i} className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2">
                    <span className="flex h-6 w-8 items-center justify-center rounded-md bg-white/10 text-white">
                      <m.icon className="w-3.5 h-3.5" />
                    </span>
                    <div className="flex-1">
                      <p className="text-sm text-white">{m.map}</p>
                      <p className="text-[10px] text-white/40">{m.result}</p>
                    </div>
                    <div className={'h-2 w-2 rounded-full ' + (m.result === 'Win' ? 'bg-green-400' : 'bg-red-400')} />
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Quick Tips */}
            <motion.div variants={fadeLeft} className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xl">
              <div className="mb-3 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-white">Quick Tips</h3>
              </div>
              <div className="space-y-2 text-xs text-white/50">
                <p>- Press <span className="text-purple-400">Quick Play</span> to find a match instantly</p>
                <p>- Create a room to play with friends</p>
                <p>- Lock rooms with a password for private games</p>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Create Room Modal */}
      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={() => setShowCreate(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-white/10 bg-gradient-to-br from-indigo-900/90 to-purple-900/90 p-6 backdrop-blur-2xl"
            >
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">Create Room</h2>
                <button
                  onClick={() => setShowCreate(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-white/40 transition-colors hover:border-red-500/50 hover:text-red-400"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-white/60">Room Name</label>
                  <input
                    type="text"
                    placeholder="Enter room name..."
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-purple-500/50"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-white/60">Map</label>
                  <div className="grid grid-cols-2 gap-2">
                    {MAPS.map((map) => (
                      <button
                        key={map.id}
                        onClick={() => setSelectedMap(map.id)}
                        className={'flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition-all ' + (selectedMap === map.id ? 'border-purple-500/50 bg-purple-500/20 text-white' : 'border-white/10 bg-white/5 text-white/60 hover:border-white/20')}
                      >
                        <span className={'inline-block rounded-md bg-gradient-to-r ' + map.color + ' px-1.5 text-[10px] font-bold text-white'}>
                          <map.icon className="w-3.5 h-3.5" />
                        </span>
                        {map.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-white/60">Password (optional)</label>
                  <input
                    type="password"
                    placeholder="Leave empty for public"
                    value={roomPassword}
                    onChange={(e) => setRoomPassword(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-purple-500/50"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-white/60">Auction Timer: {auctionTimer}s</label>
                  <input
                    type="range"
                    min={3}
                    max={5}
                    step={1}
                    value={auctionTimer}
                    onChange={(e) => setAuctionTimer(parseInt(e.target.value))}
                    className="w-full accent-purple-500"
                  />
                  <div className="flex justify-between text-[10px] text-white/30 mt-0.5">
                    <span>3s (Fast)</span>
                    <span>4s (Normal)</span>
                    <span>5s (Slow)</span>
                  </div>
                </div>
                <div className="border-t border-white/10 pt-4 mt-2">
                  <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">Game Settings</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-white/60">Starting Cash</label>
                      <div className="flex items-center gap-2">
                        <input type="range" min={500} max={5000} step={1} value={startingCash}
                          onChange={(e) => { const v = parseInt(e.target.value); setStartingCash(v); setStartingCashText(String(v)); }} className="flex-1 accent-purple-500" />
                        <div className="flex items-center bg-white/10 rounded-lg border border-white/10">
                          <span className="text-xs text-white/40 px-1.5">$</span>
                          <input type="text" inputMode="numeric" value={startingCashText}
                            onChange={(e) => { setStartingCashText(e.target.value); }}
                            onBlur={() => { const v = parseInt(startingCashText); if (!isNaN(v)) { const clamped = Math.min(5000, Math.max(500, v)); setStartingCash(clamped); setStartingCashText(String(clamped)); } else { setStartingCashText(String(startingCash)); } }}
                            onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                            className="w-16 bg-transparent text-xs text-white text-right py-1.5 pr-1.5 focus:outline-none" />
                        </div>
                      </div>
                      <div className="flex justify-between text-[10px] text-white/30 mt-0.5"><span>$500</span><span>$5,000</span></div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-white/60">Pass GO Salary</label>
                      <div className="flex items-center gap-2">
                        <input type="range" min={0} max={1000} step={1} value={passGoSalary}
                          onChange={(e) => { const v = parseInt(e.target.value); setPassGoSalary(v); setPassGoSalaryText(String(v)); }} className="flex-1 accent-purple-500" />
                        <div className="flex items-center bg-white/10 rounded-lg border border-white/10">
                          <span className="text-xs text-white/40 px-1.5">$</span>
                          <input type="text" inputMode="numeric" value={passGoSalaryText}
                            onChange={(e) => { setPassGoSalaryText(e.target.value); }}
                            onBlur={() => { const v = parseInt(passGoSalaryText); if (!isNaN(v)) { const clamped = Math.min(1000, Math.max(0, v)); setPassGoSalary(clamped); setPassGoSalaryText(String(clamped)); } else { setPassGoSalaryText(String(passGoSalary)); } }}
                            onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                            className="w-16 bg-transparent text-xs text-white text-right py-1.5 pr-1.5 focus:outline-none" />
                        </div>
                      </div>
                      <div className="flex justify-between text-[10px] text-white/30 mt-0.5"><span>$0</span><span>$1,000</span></div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-white/60">Landing on GO Bonus</label>
                      <div className="flex items-center gap-2">
                        <input type="range" min={0} max={2000} step={1} value={landingGoBonus}
                          onChange={(e) => { const v = parseInt(e.target.value); setLandingGoBonus(v); setLandingGoBonusText(String(v)); }} className="flex-1 accent-purple-500" />
                        <div className="flex items-center bg-white/10 rounded-lg border border-white/10">
                          <span className="text-xs text-white/40 px-1.5">$</span>
                          <input type="text" inputMode="numeric" value={landingGoBonusText}
                            onChange={(e) => { setLandingGoBonusText(e.target.value); }}
                            onBlur={() => { const v = parseInt(landingGoBonusText); if (!isNaN(v)) { const clamped = Math.min(2000, Math.max(0, v)); setLandingGoBonus(clamped); setLandingGoBonusText(String(clamped)); } else { setLandingGoBonusText(String(landingGoBonus)); } }}
                            onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                            className="w-16 bg-transparent text-xs text-white text-right py-1.5 pr-1.5 focus:outline-none" />
                        </div>
                      </div>
                      <div className="flex justify-between text-[10px] text-white/30 mt-0.5"><span>$0</span><span>$2,000</span></div>
                    </div>
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-white/60">Free Parking Pool</label>
                      <button onClick={() => setFreeParkingPool(!freeParkingPool)}
                        className={`w-10 h-5 rounded-full transition-colors ${freeParkingPool ? 'bg-purple-500' : 'bg-white/20'}`}>
                        <div className={`w-4 h-4 rounded-full bg-white transition-transform ${freeParkingPool ? 'translate-x-5' : 'translate-x-0.5'}`} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-white/60">Skip Turn at Free Parking</label>
                      <button onClick={() => setFreeParkingSkipTurn(!freeParkingSkipTurn)}
                        className={`w-10 h-5 rounded-full transition-colors ${freeParkingSkipTurn ? 'bg-purple-500' : 'bg-white/20'}`}>
                        <div className={`w-4 h-4 rounded-full bg-white transition-transform ${freeParkingSkipTurn ? 'translate-x-5' : 'translate-x-0.5'}`} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-white/60">Jailed Players Collect Rent</label>
                      <button onClick={() => setJailRentEnabled(!jailRentEnabled)}
                        className={`w-10 h-5 rounded-full transition-colors ${jailRentEnabled ? 'bg-purple-500' : 'bg-white/20'}`}>
                        <div className={`w-4 h-4 rounded-full bg-white transition-transform ${jailRentEnabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
                      </button>
                    </div>
                  </div>
                </div>
                {error && <p className="text-sm text-red-400">{error}</p>}
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowCreate(false)}
                    className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white/60 transition-colors hover:border-white/20 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={createRoom}
                    className="flex-1 rounded-xl bg-gradient-to-r from-purple-600 to-purple-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-all hover:from-purple-500 hover:to-purple-400"
                  >
                    Create
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Toast */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-red-900/80 border border-red-500/30 px-5 py-3 text-sm text-red-200 shadow-2xl backdrop-blur-xl"
          >
            {error}
            <button onClick={() => setError('')} className="ml-3 text-red-300 hover:text-white">✕</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Join by Code Modal */}
      <AnimatePresence>
        {showJoinByCode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={() => setShowJoinByCode(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-white/10 bg-gradient-to-br from-indigo-900/90 to-purple-900/90 p-6 backdrop-blur-2xl"
            >
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-blue-400" />
                  <h2 className="text-lg font-semibold text-white">Join Room</h2>
                </div>
                <button
                  onClick={() => setShowJoinByCode(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-white/40 transition-colors hover:border-red-500/50 hover:text-red-400"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-white/60">Room Code</label>
                  <input
                    type="text"
                    placeholder="Enter 6-character code..."
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    maxLength={6}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-purple-500/50 uppercase tracking-widest font-mono font-bold"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && joinCode.length >= 4) {
                        setShowJoinByCode(false);
                        tryJoinRoom(joinCode);
                      }
                    }}
                  />
                </div>
                <p className="text-xs text-white/40">Enter the 6-character room code shown in the room list</p>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowJoinByCode(false)}
                    className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white/60 transition-colors hover:border-white/20 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => { setShowJoinByCode(false); tryJoinRoom(joinCode); }}
                    disabled={joinCode.length < 4}
                    className="flex-1 rounded-xl bg-gradient-to-r from-purple-600 to-purple-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-all hover:from-purple-500 hover:to-purple-400 disabled:opacity-50"
                  >
                    Join
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Join Room Password Modal */}
      <AnimatePresence>
        {showJoinModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={() => setShowJoinModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-white/10 bg-gradient-to-br from-indigo-900/90 to-purple-900/90 p-6 backdrop-blur-2xl"
            >
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-amber-400" />
                  <h2 className="text-lg font-semibold text-white">Room Locked</h2>
                </div>
                <button
                  onClick={() => setShowJoinModal(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-white/40 transition-colors hover:border-red-500/50 hover:text-red-400"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mb-4 text-sm text-white/60">Room <span className="font-semibold text-white">{pendingJoinCode}</span> requires a password</p>
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-white/60">Password</label>
                  <input
                    type="password"
                    placeholder="Enter room password..."
                    value={joinPassword}
                    onChange={(e) => setJoinPassword(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-purple-500/50"
                    onKeyDown={(e) => e.key === 'Enter' && joinWithPassword()}
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowJoinModal(false)}
                    className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white/60 transition-colors hover:border-white/20 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={joinWithPassword}
                    className="flex-1 rounded-xl bg-gradient-to-r from-purple-600 to-purple-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition-all hover:from-purple-500 hover:to-purple-400"
                  >
                    Join
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
