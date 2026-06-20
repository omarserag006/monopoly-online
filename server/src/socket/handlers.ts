import { Server, Socket } from 'socket.io';
import bcrypt from 'bcryptjs';
import { GameEngine } from '../game/engine';
import { prisma } from '../index';
import { getMap } from '../game/maps';
import { rooms, userSocketMap, socketRoomMap, saveActiveGame, removeActiveGame, RoomData } from '../persistence';

const COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#eab308', '#a855f7', '#f97316', '#ec4899', '#06b6d4', '#14b8a6', '#8b5cf6', '#f43f5e', '#84cc16', '#e879f9', '#0ea5e9', '#6366f1', '#f59e0b'];

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let i = 0; i < 20; i++) {
    let code = '';
    for (let j = 0; j < 6; j++) code += chars[Math.floor(Math.random() * chars.length)];
    if (!rooms.has(code)) return code;
  }
  return 'FALLBK';
}

function getPlayerId(room: RoomData, socket: Socket): string {
  const player = room.players.find(p => p.socketId === socket.id);
  if (!player || !room.playerIdMap) return '';
  return room.playerIdMap[player.userId] || '';
}

async function verifyRoomPassword(room: RoomData, password: string | undefined): Promise<boolean> {
  if (!room.passwordHash) return true;
  if (!password) return false;
  try {
    return await bcrypt.compare(password, room.passwordHash);
  } catch {
    return false;
  }
}

function emitGameState(room: RoomData, io: Server) {
  if (!room.gameEngine) return;
  const spectatorUserIds: string[] = [];
  for (const sid of room.spectators) {
    const pending = room.pendingPlayers.find(p => p.socketId === sid);
    if (pending) { spectatorUserIds.push(pending.userId); continue; }
    const player = room.players.find(p => p.socketId === sid);
    if (player) spectatorUserIds.push(player.userId);
  }
  room.gameEngine.setSpectatingUserIds(spectatorUserIds);
  io.to(room.code).emit('game-state', room.gameEngine.getPublicState());
}

async function broadcastRoomUpdate(io: Server, code: string) {
  const room = rooms.get(code);
  if (!room) return;
  io.to(code).emit('players-update', room.players);

  io.emit('lobby-room-update', {
    code: room.code,
    name: room.name,
    playerCount: room.players.length,
    spectatorCount: room.spectators.length,
    hasGame: room.gameEngine !== null,
    hasPassword: !!room.passwordHash,
  });
}

export function setupSocketHandlers(io: Server) {
  io.on('connection', (socket: Socket) => {
    console.log(`Client connected: ${socket.id}`);

    /* ────── JOIN LOBBY ────── */
    socket.on('join-lobby', async (data: { userId: string; username: string }) => {
      userSocketMap.set(data.userId, socket.id);
      socket.data.userId = data.userId;
      socket.data.username = data.username || 'Player';

      const inMemRooms = Array.from(rooms.values())
        .filter(r => r.players.length < 8)
        .map(r => ({
          code: r.code,
          name: r.name,
          playerCount: r.players.length,
          spectatorCount: r.spectators.length,
          hasGame: r.gameEngine !== null,
          hasPassword: !!r.passwordHash,
        }));

      let dbRooms: any[] = [];
      try {
        dbRooms = await prisma.room.findMany({
          where: { isActive: true },
          include: { _count: { select: { players: true } } },
          orderBy: { createdAt: 'desc' },
          take: 50,
        });
      } catch {}

      const allCodes = new Set(inMemRooms.map(r => r.code));
      const merged = [...inMemRooms];
      for (const db of dbRooms) {
        if (!allCodes.has(db.code)) {
          merged.push({
            code: db.code,
            name: db.name,
            playerCount: db._count.players,
            spectatorCount: 0,
            hasGame: false,
            hasPassword: !!db.password,
          });
        }
      }

      socket.emit('lobby-rooms', merged);
      socket.broadcast.emit('user-online', { userId: data.userId, username: data.username });
    });

    /* ────── CREATE ROOM ────── */
    socket.on('create-room', async (data: { name?: string; password?: string; maxPlayers?: number; settings?: any }) => {
      const code = generateRoomCode();
      let passwordHash: string | undefined;
      if (data.password) {
        passwordHash = await bcrypt.hash(data.password, 10);
      }

      const room: RoomData = {
        id: code,
        code,
        name: data.name || `${socket.data.username}'s Room`,
        hostId: socket.data.userId,
        passwordHash,
        players: [{
          socketId: socket.id,
          userId: socket.data.userId,
          username: socket.data.username,
          isReady: false,
          color: COLORS[0],
        }],
        settings: data.settings || {},
        gameEngine: null,
        spectators: [],
        pendingPlayers: [],
      };

      rooms.set(code, room);
      socket.join(code);
      socketRoomMap.set(socket.id, code);
      socket.emit('room-joined', {
        code, name: room.name, players: room.players, hostId: room.hostId, settings: room.settings,
        hasPassword: !!passwordHash, maxPlayers: data.maxPlayers || 16,
      });
      io.emit('room-updated', { code, name: room.name, playerCount: 1 });

      // Persist to DB
      try {
        await prisma.room.upsert({
          where: { code },
          update: { name: room.name, hostId: room.hostId, password: passwordHash || null, isActive: true },
          create: {
            code, name: room.name, hostId: room.hostId, maxPlayers: data.maxPlayers || 16,
            password: passwordHash || null,
          },
        });
      } catch {}
    });

    /* ────── JOIN ROOM ────── */
    socket.on('join-room', async (data: { code: string; password?: string }) => {
      const code = data.code.toUpperCase();
      const userId = socket.data.userId;
      console.log(`[JOIN-ROOM] User ${userId} attempting to join room ${code}`);

      let room = rooms.get(code);
      console.log(`[JOIN-ROOM] rooms.get(${code}): ${room ? 'FOUND in memory' : 'NOT in memory'} (map size: ${rooms.size})`);

      // Room not in memory — try to load from DB (e.g. REST-created room or post-restart)
      if (!room) {
        console.log(`[JOIN-ROOM] Room ${code} not in memory, attempting DB load...`);
        try {
          const dbRoom = await prisma.room.findUnique({
            where: { code },
            include: { players: { include: { user: { select: { username: true } } } }, settings: true },
          });
          if (dbRoom) {
            console.log(`[JOIN-ROOM] DB room ${code} found (${dbRoom.players.length} players in DB)`);
            room = {
              id: dbRoom.id,
              code: dbRoom.code,
              name: dbRoom.name,
              hostId: dbRoom.hostId,
              passwordHash: dbRoom.password || undefined,
              settings: dbRoom.settings ? { ...dbRoom.settings } : {},
              gameEngine: null,
              spectators: [],
              pendingPlayers: [],
              players: dbRoom.players.map(p => ({
                socketId: '',
                userId: p.userId,
                username: (p.user as any)?.username || 'Unknown',
                isReady: p.isReady,
                color: p.color || COLORS[0],
              })),
              playerIdMap: {},
            };
            rooms.set(code, room);
            console.log(`[JOIN-ROOM] DB room ${code} loaded into memory (${room.players.length} players)`);
          } else {
            console.log(`[JOIN-ROOM] DB room ${code} NOT FOUND in database`);
          }
        } catch (dbErr) {
          console.error(`[JOIN-ROOM] DB load failed for room ${code}:`, dbErr);
        }
      }

      if (!room) {
        console.log(`[JOIN-ROOM] FINAL: room ${code} not found anywhere — emitting error to ${userId}`);
        socket.emit('error', 'Room not found');
        return;
      }

      if (room.passwordHash) {
        const valid = await verifyRoomPassword(room, data.password);
        if (!valid) {
          socket.emit('error', 'Incorrect password');
          return;
        }
      }

      if (room.gameEngine) {
        // Game in progress — add as spectator, pending to join next round
        const alreadyPending = room.pendingPlayers.some(p => p.userId === socket.data.userId);
        const alreadySpectating = room.spectators.includes(socket.id);
        if (!alreadyPending && !alreadySpectating) {
          const takenColors = room.players.map(p => p.color).concat(room.pendingPlayers.map(p => p.color));
          const availableColor = COLORS.find(c => !takenColors.includes(c)) || COLORS[0];
          room.pendingPlayers.push({
            socketId: socket.id,
            userId: socket.data.userId,
            username: socket.data.username || 'Player',
            color: availableColor,
          });
          room.spectators.push(socket.id);
          socket.join(code);
          socketRoomMap.set(socket.id, code);
          io.to(code).emit('pending-players', room.pendingPlayers);
          io.to(code).emit('spectator-count', room.spectators.length);
          socket.emit('spectating', { code, pendingJoin: true });
          emitGameState(room, io);
          socket.emit('game-log', room.gameEngine.getLog());
          const state = room.gameEngine.getPublicState();
          console.log(`[JOIN-ROOM] Player ${socket.data.userId} added as pending spectator for round ${state.round}`);
        } else if (alreadySpectating) {
          socket.join(code);
          socketRoomMap.set(socket.id, code);
          emitGameState(room, io);
          socket.emit('game-log', room.gameEngine.getLog());
        }
        return;
      }
      if (room.players.length >= 16) { socket.emit('error', 'Room is full'); return; }

      // If this player is already in the room (from DB), update their socketId
      const existing = room.players.find(p => p.userId === socket.data.userId);
      console.log(`[JOIN-ROOM] existing player check: ${existing ? 'FOUND userId=' + existing.userId + ' username=' + existing.username : 'NOT FOUND'}`);
      console.log(`[JOIN-ROOM] socket.data.userId=${socket.data.userId} socket.data.username=${socket.data.username}`);

      if (existing) {
        existing.socketId = socket.id;
        existing.username = socket.data.username || existing.username;
        console.log(`[JOIN-ROOM] Updated existing player: userId=${existing.userId} username=${existing.username} socketId=${existing.socketId}`);
      } else {
        const takenColors = room.players.map(p => p.color);
        const availableColor = COLORS.find(c => !takenColors.includes(c)) || COLORS[0];
        room.players.push({
          socketId: socket.id,
          userId: socket.data.userId,
          username: socket.data.username || 'Player',
          isReady: false,
          color: availableColor,
        });
        console.log(`[JOIN-ROOM] PUSHED new player: userId=${socket.data.userId} username=${socket.data.username || 'Player'} socketId=${socket.id}`);
      }

      console.log(`[JOIN-ROOM] room.players AFTER join (${room.players.length} total):`);
      room.players.forEach((p, i) => {
        console.log(`  [${i}] userId=${p.userId} username=${p.username} socketId=${p.socketId} ready=${p.isReady} color=${p.color}`);
      });

      socket.join(code);
      socketRoomMap.set(socket.id, code);
      socket.emit('room-joined', {
        code, name: room.name, players: room.players,
        hostId: room.hostId, settings: room.settings, hasPassword: !!room.passwordHash, maxPlayers: 16,
      });
      io.to(code).emit('player-joined', room.players);
      broadcastRoomUpdate(io, code);

      // Also persist the new player to DB
      try {
        await prisma.roomPlayer.upsert({
          where: { roomId_userId: { roomId: room.id, userId: socket.data.userId } },
          update: { isReady: false, color: existing?.color || COLORS.find(c => !room.players.map(p => p.color).includes(c)) || COLORS[0] },
          create: { roomId: room.id, userId: socket.data.userId, color: COLORS.find(c => !room.players.map(p => p.color).includes(c)) || COLORS[0] },
        });
      } catch {}
    });

    /* ────── CHANGE PLAYER COLOR ────── */
    socket.on('change-player-color', (data: { color: string }) => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room) return;

      const takenColors = room.players.filter(p => p.userId !== socket.data.userId).map(p => p.color);
      if (takenColors.includes(data.color)) { socket.emit('error', 'Color already taken'); return; }
      if (!COLORS.includes(data.color)) { socket.emit('error', 'Invalid color'); return; }

      const player = room.players.find(p => p.userId === socket.data.userId);
      if (player) {
        player.color = data.color;
        io.to(code).emit('players-update', room.players);
        try {
          prisma.roomPlayer.update({
            where: { roomId_userId: { roomId: room.id, userId: socket.data.userId } },
            data: { color: data.color },
          }).catch(() => {});
        } catch {}
      }
    });

    /* ────── CHANGE PLAYER TOKEN ────── */
    socket.on('change-player-token', (data: { tokenIndex: number }) => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room) return;

      const idx = data.tokenIndex;
      if (typeof idx !== 'number' || idx < 0 || idx > 7) return;

      const player = room.players.find(p => p.userId === socket.data.userId);
      if (player) {
        (player as any).tokenIndex = idx;
        io.to(code).emit('players-update', room.players);
      }
      const pending = room.pendingPlayers.find(p => p.userId === socket.data.userId);
      if (pending) {
        (pending as any).tokenIndex = idx;
        io.to(code).emit('players-update', room.players);
      }
    });

    /* ────── SPECTATE ────── */
    socket.on('spectate-room', (data: { code: string }) => {
      const room = rooms.get(data.code.toUpperCase());
      if (!room) { socket.emit('error', 'Room not found'); return; }
      if (!room.gameEngine) { socket.emit('error', 'Game not started yet'); return; }

      room.spectators.push(socket.id);
      socket.join(data.code.toUpperCase());
      socketRoomMap.set(socket.id, data.code.toUpperCase());

      emitGameState(room, io);
      socket.emit('game-log', room.gameEngine.getLog());
      io.to(data.code.toUpperCase()).emit('spectator-count', room.spectators.length);
    });

    /* ────── TOGGLE READY ────── */
    socket.on('toggle-ready', () => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || room.gameEngine) return;

      const player = room.players.find(p => p.socketId === socket.id);
      console.log(`[TOGGLE-READY] socket.id=${socket.id} userId=${socket.data?.userId}`);
      console.log(`[TOGGLE-READY] room.players:`, room.players.map(p => ({ userId: p.userId, username: p.username, socketId: p.socketId, isReady: p.isReady })));
      if (player) {
        player.isReady = !player.isReady;
        console.log(`[TOGGLE-READY] Toggled: userId=${player.userId} username=${player.username} -> ready=${player.isReady}`);
        io.to(code).emit('players-update', room.players);
      } else {
        console.log(`[TOGGLE-READY] PLAYER NOT FOUND for socket.id=${socket.id}`);
      }
    });

    /* ────── START GAME ────── */
    socket.on('start-game', () => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || room.hostId !== socket.data.userId || room.gameEngine) return;

      const activePlayers = room.players;
      if (activePlayers.length < 2) {
        socket.emit('error', 'Need at least 2 players');
        return;
      }

      const engine = new GameEngine(
        code,
        room.settings.mapId || 'egypt',
        activePlayers.map((p, i) => ({
          userId: p.userId,
          username: p.username,
          order: i,
          color: p.color,
          tokenIndex: (p as any).tokenIndex ?? i,
        })),
        room.settings
      );

      const state = engine.getState();
      room.playerIdMap = {};
      for (const p of state.players) {
        room.playerIdMap[p.userId] = p.id;
      }

      room.gameEngine = engine;
      engine.startGame();

      io.to(code).emit('game-started', engine.getPublicState());
      io.to(code).emit('game-log', engine.getLog());

      // Persist immediately
      saveActiveGame(room);
    });

    /* ────── ROLL DICE ────── */
    socket.on('roll-dice', () => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;

      try {
        const playerId = getPlayerId(room, socket);
        if (!playerId) { socket.emit('error', 'Player not found'); return; }
        const result = room.gameEngine.rollDice(playerId);
        io.to(code).emit('dice-result', result.dice);
        emitGameState(room, io);
        io.to(code).emit('game-events', result.events);
        io.to(code).emit('game-log', room.gameEngine.getLog());
        saveActiveGame(room);
      } catch (err: any) {
        socket.emit('error', err.message);
      }
    });

    /* ────── PAY JAIL FINE ────── */
    socket.on('pay-jail-fine', () => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;
      const playerId = getPlayerId(room, socket);
      if (!playerId) { socket.emit('error', 'Player not found'); return; }
      try {
        const result = room.gameEngine.payJailFine(playerId);
        emitGameState(room, io);
        io.to(code).emit('game-events', result.events);
        io.to(code).emit('game-log', room.gameEngine.getLog());
        saveActiveGame(room);
      } catch (err: any) {
        socket.emit('error', err.message);
      }
    });

    /* ────── USE JAIL FREE CARD ────── */
    socket.on('use-jail-free-card', () => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;
      const playerId = getPlayerId(room, socket);
      if (!playerId) { socket.emit('error', 'Player not found'); return; }
      try {
        const result = room.gameEngine.useJailFreeCard(playerId);
        emitGameState(room, io);
        io.to(code).emit('game-events', result.events);
        io.to(code).emit('game-log', room.gameEngine.getLog());
        saveActiveGame(room);
      } catch (err: any) {
        socket.emit('error', err.message);
      }
    });

    /* ────── BUY PROPERTY ────── */
    socket.on('buy-property', (data: { spaceId: number }) => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;

      const playerId = getPlayerId(room, socket);
      if (!playerId) { socket.emit('error', 'Player not found'); return; }
      const result = room.gameEngine.buyProperty(playerId, data.spaceId);
      if (result.success) {
        emitGameState(room, io);
        io.to(code).emit('game-events', result.events);
        io.to(code).emit('game-log', room.gameEngine.getLog());
        saveActiveGame(room);
      }
    });

    /* ────── AUCTION ────── */
    socket.on('auction-property', (data: { spaceId: number }) => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;

      const playerId = getPlayerId(room, socket);
      if (!playerId) { socket.emit('error', 'Player not found'); return; }
      const result = room.gameEngine.startAuction(
        data.spaceId,
        playerId,
        (timeLeft: number) => {
          io.to(code).emit('game-events', [{ type: 'auction-tick', timeLeft }]);
        },
        (events: any[]) => {
          emitGameState(room, io);
          io.to(code).emit('game-events', events);
          io.to(code).emit('game-log', room.gameEngine!.getLog());
          saveActiveGame(room);
        }
      );
      emitGameState(room, io);
      io.to(code).emit('game-events', result.events);
      io.to(code).emit('game-log', room.gameEngine.getLog());
      saveActiveGame(room);
    });

    socket.on('auction-bid', (data: { spaceId: number; amount: number }) => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;

      const playerId = getPlayerId(room, socket);
      if (!playerId) { socket.emit('error', 'Player not found'); return; }
      const result = room.gameEngine.processAuctionBid(playerId, data.amount);
      emitGameState(room, io);
      io.to(code).emit('game-events', result.events);
      io.to(code).emit('game-log', room.gameEngine.getLog());
      saveActiveGame(room);
    });

    socket.on('auction-pass', (data: { spaceId: number }) => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;

      const playerId = getPlayerId(room, socket);
      if (!playerId) { socket.emit('error', 'Player not found'); return; }
      const result = room.gameEngine.processAuctionPass(playerId);
      emitGameState(room, io);
      io.to(code).emit('game-events', result.events);
      io.to(code).emit('game-log', room.gameEngine.getLog());
      saveActiveGame(room);
    });

    /* ────── PULL CARD ────── */
    socket.on('pull-card', (data: { deckType: 'hazak' | 'mohakim'; forceCardId?: string }) => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;

      const playerId = getPlayerId(room, socket);
      if (!playerId) { socket.emit('error', 'Player not found'); return; }
      const result = room.gameEngine.pullCard(playerId, data.deckType, data.forceCardId);
      emitGameState(room, io);
      io.to(code).emit('game-events', result.events);
      io.to(code).emit('game-log', room.gameEngine.getLog());
      saveActiveGame(room);
    });

    /* ────── TEST: FREE MOVE (TEMP) ────── */
    socket.on('test-free-move', () => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;

      const playerId = getPlayerId(room, socket);
      if (!playerId) { socket.emit('error', 'Player not found'); return; }
      const result = room.gameEngine.pullCard(playerId, 'hazak', 'h28');
      emitGameState(room, io);
      io.to(code).emit('game-events', result.events);
      io.to(code).emit('game-log', room.gameEngine.getLog());
      saveActiveGame(room);
    });

    /* ────── CHOOSE PLAYER (card effect) ────── */
    socket.on('choose-player', (data: { targetPlayerId: string }) => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;

      const playerId = getPlayerId(room, socket);
      if (!playerId) { socket.emit('error', 'Player not found'); return; }
      try {
        const result = room.gameEngine.choosePlayer(playerId, data.targetPlayerId);
        emitGameState(room, io);
        io.to(code).emit('game-events', result.events);
        io.to(code).emit('game-log', room.gameEngine.getLog());
        saveActiveGame(room);
      } catch (err: any) {
        socket.emit('error', err.message);
      }
    });

    /* ────── CHOOSE PROPERTY GIVE (card effect) ────── */
    socket.on('choose-property-give', (data: { spaceId: number }) => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;

      const playerId = getPlayerId(room, socket);
      if (!playerId) { socket.emit('error', 'Player not found'); return; }
      try {
        const result = room.gameEngine.choosePropertyGive(playerId, data.spaceId);
        emitGameState(room, io);
        io.to(code).emit('game-events', result.events);
        io.to(code).emit('game-log', room.gameEngine.getLog());
        saveActiveGame(room);
      } catch (err: any) {
        socket.emit('error', err.message);
      }
    });

    /* ────── PICK SPACE (free-move) ────── */
    socket.on('pick-space', (data: { spaceId: number }) => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;

      const playerId = getPlayerId(room, socket);
      if (!playerId) { socket.emit('error', 'Player not found'); return; }
      try {
        const result = room.gameEngine.pickSpace(playerId, data.spaceId);
        emitGameState(room, io);
        io.to(code).emit('game-events', result.events);
        io.to(code).emit('game-log', room.gameEngine.getLog());
        saveActiveGame(room);
      } catch (err: any) {
        socket.emit('error', err.message);
      }
    });

    /* ────── BUILD HOUSE ────── */
    socket.on('build-house', (data: { spaceId: number }) => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;

      const playerId = getPlayerId(room, socket);
      if (!playerId) { socket.emit('error', 'Player not found'); return; }
      const result = room.gameEngine.buildHouse(playerId, data.spaceId);
      if (result.success) {
        emitGameState(room, io);
        io.to(code).emit('game-events', result.events);
        io.to(code).emit('game-log', room.gameEngine.getLog());
        saveActiveGame(room);
      } else {
        socket.emit('error', 'Cannot build here');
      }
    });

    /* ────── MORTGAGE ────── */
    socket.on('mortgage', (data: { spaceId: number }) => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;

      const playerId = getPlayerId(room, socket);
      if (!playerId) { socket.emit('error', 'Player not found'); return; }
      const result = room.gameEngine.mortgageProperty(playerId, data.spaceId);
      if (result.success) {
        emitGameState(room, io);
        io.to(code).emit('game-events', result.events);
        io.to(code).emit('game-log', room.gameEngine.getLog());
        saveActiveGame(room);
      }
    });

    /* ────── SELL HOUSE ────── */
    socket.on('sell-house', (data: { spaceId: number }) => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;

      const playerId = getPlayerId(room, socket);
      if (!playerId) { socket.emit('error', 'Player not found'); return; }
      const result = room.gameEngine.sellHouse(playerId, data.spaceId);
      if (result.success) {
        emitGameState(room, io);
        io.to(code).emit('game-events', result.events);
        io.to(code).emit('game-log', room.gameEngine.getLog());
        saveActiveGame(room);
      }
    });

    /* ────── DECLARE BANKRUPTCY ────── */
    socket.on('declare-bankruptcy', () => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;

      const playerId = getPlayerId(room, socket);
      if (!playerId) { socket.emit('error', 'Player not found'); return; }
      const result = room.gameEngine.declareBankruptcy(playerId);
      emitGameState(room, io);
      io.to(code).emit('game-events', result.events);
      io.to(code).emit('game-log', room.gameEngine.getLog());

      // Move bankrupt player to spectator
      const playerIdx = room.players.findIndex(p => p.userId === socket.data.userId);
      if (playerIdx !== -1) {
        const bankruptPlayer = room.players[playerIdx];
        room.players.splice(playerIdx, 1);
        room.spectators.push(socket.id);
        io.to(code).emit('players-update', room.players);
        io.to(code).emit('spectator-count', room.spectators.length);
      }

      saveActiveGame(room);

      if (room.gameEngine.getState().finished) {
        emitGameState(room, io);
        io.to(code).emit('game-over');
      }
    });

    /* ────── END TURN ────── */
    socket.on('end-turn', async () => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;

      const prevRound = room.gameEngine.getState().round;
      const result = room.gameEngine.nextTurn();
      const newRound = room.gameEngine.getState().round;

      // When a new round starts, add pending players
      if (newRound > prevRound && room.pendingPlayers.length > 0) {
        const addedPlayers: string[] = [];
        for (const pp of room.pendingPlayers) {
          const addResult = room.gameEngine.addPlayer(pp.userId, pp.username, pp.color, (pp as any).tokenIndex);
          addedPlayers.push(pp.userId);
          result.events.push(...addResult.events);
        }
        // Move from pending to active players in room
        for (const pp of room.pendingPlayers) {
          const roomPlayer = room.players.find(p => p.userId === pp.userId);
          if (roomPlayer) {
            roomPlayer.socketId = pp.socketId;
          } else {
            room.players.push({ socketId: pp.socketId, userId: pp.userId, username: pp.username, isReady: true, color: pp.color });
          }
          // Remove from spectators
          const specIdx = room.spectators.indexOf(pp.socketId);
          if (specIdx !== -1) room.spectators.splice(specIdx, 1);
        }
        room.pendingPlayers = [];
        io.to(code).emit('players-update', room.players);
        io.to(code).emit('pending-players', []);
        io.to(code).emit('spectator-count', room.spectators.length);
      }

      emitGameState(room, io);
      io.to(code).emit('game-events', result.events);
      io.to(code).emit('game-log', room.gameEngine.getLog());
      saveActiveGame(room);

      if (room.gameEngine.getState().finished) {
        emitGameState(room, io);
        io.to(code).emit('game-over');
        await removeActiveGame(room.code);
      }
      await persistGame(room);
    });

    /* ────── TRADE OFFER ────── */
    socket.on('trade-offer', (data: { toPlayerId: string; offeredMoney: number; requestedMoney: number; offeredProps: number[]; requestedProps: number[] }) => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine) return;

      const playerId = getPlayerId(room, socket);
      if (!playerId) { socket.emit('error', 'Player not found'); return; }

      const gs = room.gameEngine.getState();
      const fromPlayer = gs.players.find(p => p.id === playerId);
      const toPlayer = gs.players.find(p => p.id === data.toPlayerId);
      if (!fromPlayer || !toPlayer) return;

      const fromRoomPlayer = room.players.find(p => p.userId === fromPlayer.userId);
      const toRoomPlayer = room.players.find(p => p.userId === toPlayer.userId);
      if (!fromRoomPlayer || !toRoomPlayer) return;

      if (data.offeredMoney > fromPlayer.money) return socket.emit('error', 'Not enough money to offer.');
      if (data.requestedMoney > toPlayer.money) return socket.emit('error', 'Other player does not have that much money.');

      const fromOwns = (sid: number) => fromPlayer.properties.includes(sid);
      const toOwns = (sid: number) => toPlayer.properties.includes(sid);
      if (!data.offeredProps.every(fromOwns)) return socket.emit('error', 'You do not own one of those properties.');
      if (!data.requestedProps.every(toOwns)) return socket.emit('error', 'They do not own one of those properties.');

      const tradeId = `${fromPlayer.id}-${Date.now()}`;
      room.pendingTrade = {
        tradeId,
        fromPlayerId: fromPlayer.id,
        toPlayerId: toPlayer.id,
        offeredMoney: data.offeredMoney,
        requestedMoney: data.requestedMoney,
        offeredProps: data.offeredProps,
        requestedProps: data.requestedProps,
      };

      io.to(toRoomPlayer.socketId).emit('game-events', [{
        type: 'trade-incoming',
        tradeId,
        fromPlayerId: fromPlayer.id,
        fromUsername: fromPlayer.username,
        offeredMoney: data.offeredMoney,
        requestedMoney: data.requestedMoney,
        offeredProps: data.offeredProps,
        requestedProps: data.requestedProps,
      }]);
    });

    /* ────── TRADE ACCEPT ────── */
    socket.on('trade-accept', (data: { tradeId: string }) => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine || !room.pendingTrade || room.pendingTrade.tradeId !== data.tradeId) return;

      const { fromPlayerId, toPlayerId, offeredMoney, requestedMoney, offeredProps, requestedProps } = room.pendingTrade;
      const gs = room.gameEngine.getState();
      const fromPlayer = gs.players.find(p => p.id === fromPlayerId);
      const toPlayer = gs.players.find(p => p.id === toPlayerId);
      if (!fromPlayer || !toPlayer) return;

      const fromUsername = fromPlayer.username;
      const toUsername = toPlayer.username;

      room.gameEngine.executeTrade(fromPlayerId, toPlayerId, offeredMoney, requestedMoney, offeredProps, requestedProps);
      room.pendingTrade = null;

      const fromRoomPlayer = room.players.find(p => p.userId === fromPlayer.userId);
      const toRoomPlayer = room.players.find(p => p.userId === toPlayer.userId);

      emitGameState(room, io);
      io.to(code).emit('game-events', [{
        type: 'trade-result',
        accepted: true,
        fromPlayerId,
        toPlayerId,
        otherUsername: fromUsername,
      }]);
      if (fromRoomPlayer) {
        io.to(fromRoomPlayer.socketId).emit('game-events', [{
          type: 'trade-result',
          accepted: true,
          otherUsername: toUsername,
        }]);
      }
      saveActiveGame(room);
    });

    /* ────── TRADE DECLINE ────── */
    socket.on('trade-decline', (data: { tradeId: string }) => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      const room = rooms.get(code);
      if (!room || !room.gameEngine || !room.pendingTrade || room.pendingTrade.tradeId !== data.tradeId) return;

      const gs = room.gameEngine.getState();
      const fromPlayer = gs.players.find(p => p.id === room.pendingTrade!.fromPlayerId);
      const toPlayer = gs.players.find(p => p.id === room.pendingTrade!.toPlayerId);

      const fromRoomPlayer = fromPlayer ? room.players.find(p => p.userId === fromPlayer.userId) : null;
      const toRoomPlayer = toPlayer ? room.players.find(p => p.userId === toPlayer.userId) : null;

      room.pendingTrade = null;

      if (fromRoomPlayer) {
        io.to(fromRoomPlayer.socketId).emit('game-events', [{
          type: 'trade-result',
          accepted: false,
          otherUsername: toPlayer?.username || 'Player',
        }]);
      }
      if (toRoomPlayer) {
        io.to(toRoomPlayer.socketId).emit('game-events', [{
          type: 'trade-cancelled',
        }]);
      }
    });

    /* ────── RECONNECT ────── */
    socket.on('reconnect-game', () => {
      let targetRoom: RoomData | null = null;
      for (const [, r] of rooms) {
        if (r.players.some(p => p.userId === socket.data.userId)) {
          targetRoom = r;
          break;
        }
      }
      if (!targetRoom) { socket.emit('error', 'No game found to reconnect to'); return; }

      const player = targetRoom.players.find(p => p.userId === socket.data.userId);
      if (player) {
        player.socketId = socket.id;
        socket.join(targetRoom.code);
        socketRoomMap.set(socket.id, targetRoom.code);
        if (targetRoom.gameEngine) {
          emitGameState(targetRoom, io);
          socket.emit('game-log', targetRoom.gameEngine.getLog());
        }
        io.to(targetRoom.code).emit('player-reconnected', { userId: player.userId, username: player.username });
      }
    });

    /* ────── CHAT ────── */
    socket.on('chat-message', (data: { message: string }) => {
      const code = socketRoomMap.get(socket.id);
      if (!code) return;
      io.to(code).emit('chat', {
        userId: socket.data.userId,
        username: socket.data.username,
        message: data.message,
        timestamp: Date.now(),
      });
    });

    socket.on('leave-room', () => {
      handleDisconnect(socket, io);
    });

    socket.on('disconnect', () => {
      handleDisconnect(socket, io);
    });
  });
}

async function persistGame(room: RoomData) {
  if (!room.gameEngine) return;
  try {
    const state = room.gameEngine.getState();
    if (!state.finished) return;

    const game = await prisma.game.create({
      data: {
        roomId: room.id,
        status: 'COMPLETED',
        mapId: state.mapId,
        turnOrder: state.turnOrder.map(() => 0),
        currentTurn: state.currentTurn,
        phase: state.phase,
        round: state.round,
        finishedAt: new Date(),
        winnerId: state.winnerId,
        players: {
          create: state.players.map(p => ({
            userId: p.userId,
            order: p.order,
            color: p.color,
            money: p.money,
            position: p.position,
            inJail: p.inJail,
            jailTurns: p.jailTurns,
            bankrupt: p.bankrupt,
            isBot: p.isBot,
            isWinner: p.id === state.winnerId,
          })),
        },
      },
    });

    room.gameId = game.id;

    for (const p of state.players) {
      if (p.bankrupt) continue;
      const stats = await prisma.statistics.upsert({
        where: { userId: p.userId },
        update: {
          gamesPlayed: { increment: 1 },
          wins: p.id === state.winnerId ? { increment: 1 } : undefined,
          peakNetWorth: Math.max(p.netWorth, await getPeakNetWorth(p.userId)),
          propertiesBought: { increment: p.properties.length },
        },
        create: {
          userId: p.userId,
          gamesPlayed: 1,
          wins: p.id === state.winnerId ? 1 : 0,
          peakNetWorth: Math.max(0, p.netWorth),
          propertiesBought: p.properties.length,
        },
      });

      // Intentional unused reference for future use
      void stats;

      const xpGain = 50 + (p.id === state.winnerId ? 100 : 0);
      await prisma.user.update({
        where: { id: p.userId },
        data: {
          xp: { increment: xpGain },
          level: { increment: Math.floor(xpGain / 500) },
        },
      });
    }

    // Award achievements
    const mapData = getMap(state.mapId);
    for (const p of state.players) {
      const toAward: string[] = [];

      if (p.id === state.winnerId) {
        const existing = await prisma.userAchievement.findUnique({
          where: { userId_achievement: { userId: p.userId, achievement: 'FIRST_WIN' } },
        });
        if (!existing) toAward.push('FIRST_WIN');
      }

      if (state.properties.filter(prop => prop.ownerId === p.id).length >= 3) {
        const existing = await prisma.userAchievement.findUnique({
          where: { userId_achievement: { userId: p.userId, achievement: 'PROPERTY_MAGNATE' } },
        });
        if (!existing) toAward.push('PROPERTY_MAGNATE');
      }

      if (state.properties.some(prop => prop.ownerId === p.id && prop.houses >= 4)) {
        const existing = await prisma.userAchievement.findUnique({
          where: { userId_achievement: { userId: p.userId, achievement: 'HOTEL_KING' } },
        });
        if (!existing) toAward.push('HOTEL_KING');
      }

      for (const group of mapData.colorGroups) {
        const groupSpaces = mapData.spaces.filter(s => s.type === 'property' && s.group === group.id);
        if (groupSpaces.length > 0 && groupSpaces.every(s => p.properties.includes(s.id))) {
          const existing = await prisma.userAchievement.findUnique({
            where: { userId_achievement: { userId: p.userId, achievement: 'MONOPOLIST' } },
          });
          if (!existing) toAward.push('MONOPOLIST');
          break;
        }
      }

      if (p.netWorth >= 10000) {
        const existing = await prisma.userAchievement.findUnique({
          where: { userId_achievement: { userId: p.userId, achievement: 'MILLIONAIRE' } },
        });
        if (!existing) toAward.push('MILLIONAIRE');
      }

      if (!p.bankrupt) {
        const existing = await prisma.userAchievement.findUnique({
          where: { userId_achievement: { userId: p.userId, achievement: 'SURVIVOR' } },
        });
        if (!existing) toAward.push('SURVIVOR');
      }

      for (const achievement of toAward) {
        try {
          await prisma.userAchievement.create({
            data: { userId: p.userId, achievement: achievement as any },
          });
        } catch {}
      }
    }
  } catch (err) {
    console.error('Failed to persist game:', err);
  }
}

async function getPeakNetWorth(userId: string): Promise<number> {
  try {
    const s = await prisma.statistics.findUnique({ where: { userId } });
    return s?.peakNetWorth || 0;
  } catch {
    return 0;
  }
}

function handleDisconnect(socket: Socket, io: Server) {
  const code = socketRoomMap.get(socket.id);
  if (!code) return;

  const room = rooms.get(code);
  if (!room) { socketRoomMap.delete(socket.id); return; }

  const playerIndex = room.players.findIndex(p => p.socketId === socket.id);
  const specIndex = room.spectators.indexOf(socket.id);

  if (specIndex !== -1) {
    room.spectators.splice(specIndex, 1);
    io.to(code).emit('spectator-count', room.spectators.length);
    socketRoomMap.delete(socket.id);
    socket.leave(code);
    return;
  }

  if (playerIndex === -1) { socketRoomMap.delete(socket.id); return; }

  const player = room.players[playerIndex];

  if (room.gameEngine) {
    player.socketId = '';
    io.to(code).emit('player-disconnected', { userId: player.userId, username: player.username });
  } else {
    room.players.splice(playerIndex, 1);
    if (room.players.length === 0) {
      rooms.delete(code);
      io.emit('room-closed', { code });
      prisma.room.update({ where: { code }, data: { isActive: false } }).catch(() => {});
    } else {
      if (room.hostId === player.userId) {
        room.hostId = room.players[0].userId;
      }
      io.to(code).emit('players-update', room.players);
      io.to(code).emit('host-change', room.hostId);
    }
  }

  socketRoomMap.delete(socket.id);
  socket.leave(code);
}
