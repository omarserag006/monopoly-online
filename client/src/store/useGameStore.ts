import { create } from 'zustand';
import { GameState, PlayerState, RoomData, GameEvent, DiceResult, ChatMessage } from '../types/game';
import { getSocket } from '../utils/socket';

interface GameStore {
  user: { id: string; username: string; token: string } | null;
  room: RoomData | null;
  gameState: GameState | null;
  gameLog: { message: string; type: string; turn: number }[];
  chatMessages: ChatMessage[];
  events: GameEvent[];
  diceResult: DiceResult | null;
  skin: string;
  soundEnabled: boolean;
  profile: any | null;

  setUser: (user: { id: string; username: string; token: string } | null) => void;
  setRoom: (room: RoomData | null) => void;
  setGameState: (state: GameState | null) => void;
  addLog: (log: { message: string; type: string; turn: number }) => void;
  setLog: (log: { message: string; type: string; turn: number }[]) => void;
  addChat: (msg: ChatMessage) => void;
  addEvent: (event: GameEvent) => void;
  setEvents: (events: GameEvent[]) => void;
  setDiceResult: (result: DiceResult | null) => void;
  setSkin: (skin: string) => void;
  toggleSound: () => void;
  setProfile: (profile: any | null) => void;
  reconnectGame: () => void;
  reset: () => void;
}

const initialState = {
  user: null,
  room: null,
  gameState: null,
  gameLog: [],
  chatMessages: [],
  events: [],
  diceResult: null,
  skin: 'royal-egypt',
  soundEnabled: true,
  profile: null,
};

export const useGameStore = create<GameStore>((set) => ({
  ...initialState,

  setUser: (user) => set({ user }),
  setRoom: (room) => set({ room }),
  setGameState: (gameState) => set({ gameState }),
  addLog: (log) => set((state) => ({ gameLog: [log, ...state.gameLog].slice(0, 100) })),
  setLog: (gameLog) => set({ gameLog }),
  addChat: (msg) => set((state) => ({ chatMessages: [...state.chatMessages, msg].slice(-50) })),
  addEvent: (event) => set((state) => ({ events: [...state.events, event].slice(-20) })),
  setEvents: (events) => set({ events }),
  setDiceResult: (diceResult) => set({ diceResult }),
  setSkin: (skin) => set({ skin }),
  toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),
  setProfile: (profile) => set({ profile }),
  reconnectGame: () => {
    const socket = getSocket();
    socket.emit('reconnect-game');
  },
  reset: () => set(initialState),
}));
