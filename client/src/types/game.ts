export interface PlayerState {
  id: string;
  userId: string;
  username: string;
  order: number;
  money: number;
  position: number;
  inJail: boolean;
  jailTurns: number;
  jailFreeCards: number;
  skipNextTurn: boolean;
  bankrupt: boolean;
  color: string;
  tokenIndex: number;
  properties: PropertyInfo[];
  netWorth: number;
}

export interface PropertyInfo {
  spaceId: number;
  name: string;
  houses: number;
  mortgaged: boolean;
  color: string;
}

export interface PropertyState {
  spaceId: number;
  ownerId: string | null;
  houses: number;
  mortgaged: boolean;
}

export interface DiceResult {
  die1: number;
  die2: number;
  total: number;
  isDoubles: boolean;
}

export interface GameState {
  id: string;
  mapId: string;
  boardSize: number;
  spaces: BoardSpace[];
  currentTurn: number;
  turnOrder: string[];
  phase: GamePhase;
  round: number;
  diceValue: [number, number];
  freeParkingPool: number;
  started: boolean;
  finished: boolean;
  winnerId: string | null;
  players: PlayerState[];
  properties: PropertyState[];
  spectators?: string[];
  settings?: {
    jailPayEnabled?: boolean;
    freeParkingPool?: boolean;
    freeParkingSkipTurn?: boolean;
    passGoSalary?: number;
    landingGoBonus?: number;
  };
}

export type GamePhase = 'waiting' | 'roll' | 'action' | 'buy-decision' | 'auction' | 'trade' | 'build' | 'jail-decision' | 'game-over' | 'free-move' | 'card-selection' | 'choose-player' | 'choose-property';

export interface PlayerInfo {
  socketId: string;
  userId: string;
  username: string;
  isReady: boolean;
  color: string;
  tokenIndex?: number;
}

export interface RoomData {
  code: string;
  name: string;
  hostId: string;
  players: PlayerInfo[];
  settings: any;
  hasPassword?: boolean;
  hasGame?: boolean;
  maxPlayers?: number;
  spectatorCount?: number;
}

export interface GameEvent {
  type: string;
  playerId?: string;
  [key: string]: any;
}

export interface MapInfo {
  id: string;
  name: string;
  flag: string;
  description: string;
}

export interface ChatMessage {
  userId: string;
  username: string;
  message: string;
  timestamp: number;
}

export interface BoardSpace {
  id: number;
  type: string;
  name: string;
  icon: string;
  price?: number;
  color?: string;
  group?: number;
  rent?: number[];
  houseCost?: number;
  amount?: number;
}
