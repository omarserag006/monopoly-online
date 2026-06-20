import { prisma } from './index';
import { GameEngine } from './game/engine';
import { GameState, GameSettings } from './game/types';

export interface RoomData {
  id: string;
  code: string;
  name: string;
  hostId: string;
  password?: string;
  passwordHash?: string;
  players: { socketId: string; userId: string; username: string; isReady: boolean; color: string; tokenIndex?: number }[];
  settings: any;
  gameEngine: GameEngine | null;
  spectators: string[];
  pendingPlayers: { socketId: string; userId: string; username: string; color: string; tokenIndex?: number }[];
  gameId?: string;
  playerIdMap?: Record<string, string>;
  pendingTrade?: {
    tradeId: string;
    fromPlayerId: string;
    toPlayerId: string;
    offeredMoney: number;
    requestedMoney: number;
    offeredProps: number[];
    requestedProps: number[];
  } | null;
}

const rooms = new Map<string, RoomData>();
const userSocketMap = new Map<string, string>();
const socketRoomMap = new Map<string, string>();

export { rooms, userSocketMap, socketRoomMap };

export async function saveActiveGame(room: RoomData): Promise<void> {
  if (!room.gameEngine) return;
  try {
    const data = room.gameEngine.getSaveData();
    await prisma.activeGame.upsert({
      where: { code: room.code },
      update: {
        stateJson: JSON.stringify(data.state),
        settingsJson: JSON.stringify(data.settings),
        roomJson: JSON.stringify({
          id: room.id,
          code: room.code,
          name: room.name,
          hostId: room.hostId,
          password: room.password,
          settings: room.settings,
          spectators: room.spectators,
          gameId: room.gameId,
          playerIdMap: room.playerIdMap,
          log: data.log,
          usedTreasures: data.usedTreasures,
        }),
      },
      create: {
        code: room.code,
        hostId: room.hostId,
        stateJson: JSON.stringify(data.state),
        settingsJson: JSON.stringify(data.settings),
        roomJson: JSON.stringify({
          id: room.id,
          code: room.code,
          name: room.name,
          hostId: room.hostId,
          password: room.password,
          settings: room.settings,
          spectators: room.spectators,
          gameId: room.gameId,
          playerIdMap: room.playerIdMap,
          log: data.log,
          usedTreasures: data.usedTreasures,
        }),
      },
    });
  } catch (err) {
    console.error(`Failed to save active game ${room.code}:`, err);
  }
}

export async function removeActiveGame(code: string): Promise<void> {
  try {
    await prisma.activeGame.delete({ where: { code } }).catch(() => {});
  } catch {}
}

export async function restoreActiveGames(): Promise<void> {
  try {
    const saved = await prisma.activeGame.findMany();
    for (const entry of saved) {
      try {
        const state: GameState = JSON.parse(entry.stateJson);
        const settings: GameSettings = JSON.parse(entry.settingsJson);
        const roomMeta = JSON.parse(entry.roomJson);

        const engine = GameEngine.fromSaveData(
          { state, settings, log: roomMeta.log || [], usedTreasures: roomMeta.usedTreasures || [] },
          state.id
        );

        const room: RoomData = {
          id: roomMeta.id || entry.code,
          code: entry.code,
          name: roomMeta.name || 'Restored Room',
          hostId: roomMeta.hostId || entry.hostId,
          password: roomMeta.password,
          settings: roomMeta.settings || {},
          gameEngine: engine,
          spectators: roomMeta.spectators || [],
          pendingPlayers: roomMeta.pendingPlayers || [],
          players: state.players.map(p => ({
            socketId: '',
            userId: p.userId,
            username: p.username,
            isReady: true,
            color: p.color,
          })),
          gameId: roomMeta.gameId,
          playerIdMap: roomMeta.playerIdMap || {},
        };

        // Rebuild playerIdMap if missing
        if (!room.playerIdMap || Object.keys(room.playerIdMap).length === 0) {
          room.playerIdMap = {};
          for (const p of state.players) {
            room.playerIdMap[p.userId] = p.id;
          }
        }

        rooms.set(entry.code, room);
        console.log(`Restored active game: ${entry.code} (${state.players.length} players, round ${state.round})`);
      } catch (parseErr) {
        console.error(`Failed to parse active game ${entry.code}:`, parseErr);
      }
    }
    console.log(`Restored ${saved.length} active games from database`);
  } catch (err) {
    console.error('Failed to restore active games:', err);
  }
}
