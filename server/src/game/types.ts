export interface BoardSpace {
  id: number;
  type: 'property' | 'station' | 'utility' | 'tax' | 'chance' | 'treasure' | 'go' | 'jail' | 'free-parking' | 'go-to-jail' | 'mohakim' | 'hazak' | 'hazak-mohakim';
  name: string;
  icon?: string;
  price?: number;
  color?: string;
  group?: number;
  rent?: number[];
  houseCost?: number;
  amount?: number;
}

export interface MapData {
  id: string;
  name: string;
  flag: string;
  description: string;
  spaces: BoardSpace[];
  colorGroups: ColorGroup[];
  boardSize: number;
}

export interface ColorGroup {
  id: number;
  name: string;
  color: string;
  propertyCount: number;
}

export interface PlayerState {
  id: string;
  userId: string;
  username: string;
  order: number;
  money: number;
  position: number;
  inJail: boolean;
  jailTurns: number;
  bankrupt: boolean;
  isBot: boolean;
  color: string;
  tokenIndex: number;
  properties: number[];
  netWorth: number;
  jailFreeCards: number;
  skipNextTurn: boolean;
}

export interface PropertyState {
  spaceId: number;
  ownerId: string | null;
  houses: number;
  mortgaged: boolean;
}

export interface GameState {
  id: string;
  mapId: string;
  boardSize: number;
  players: PlayerState[];
  properties: PropertyState[];
  currentTurn: number;
  phase: GamePhase;
  round: number;
  turnOrder: string[];
  diceValue: [number, number];
  doublesCount: number;
  pendingDoubleRoll: boolean;
  pendingHazakMohakim: boolean;
  hmCardsPulled: number;
  pendingChoice: { type: 'player-pay' | 'property-give'; amount?: number; targetPlayerId?: string } | null;
  freeParkingPool: number;
  started: boolean;
  finished: boolean;
  winnerId: string | null;
  lastAction: string | null;
}

export type GamePhase =
  | 'waiting'
  | 'roll'
  | 'action'
  | 'buy-decision'
  | 'auction'
  | 'trade'
  | 'build'
  | 'jail-decision'
  | 'game-over'
  | 'choose-player'
  | 'choose-property';

export interface GameSettings {
  startingCash: number;
  turnTimer: number;
  auctionEnabled: boolean;
  auctionTimerDuration: number;
  mortgagesEnabled: boolean;
  jailEnabled: boolean;
  fastModeEnabled: boolean;
  botsEnabled: boolean;
  botCount: number;
  incomeMultiplier: number;
  treasureFrequency: string;
  mapId: string;
  passGoSalary: number;
  freeParkingPool: boolean;
  landingGoBonus: number;
  freeParkingSkipTurn: boolean;
  jailPayEnabled: boolean;
  jailRentEnabled: boolean;
}

export interface DiceResult {
  die1: number;
  die2: number;
  total: number;
  isDoubles: boolean;
}
