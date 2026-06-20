import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { prisma } from '../index';
import { rooms } from '../persistence';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'royal-trade-secret-key';

function authMiddleware(req: Request, res: Response, next: any) {
  try {
    const auth = req.headers.authorization?.replace('Bearer ', '');
    if (!auth) return res.status(401).json({ error: 'Unauthorized' });
    const decoded = jwt.verify(auth, JWT_SECRET) as { userId: string };
    (req as any).userId = decoded.userId;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

router.get('/', authMiddleware, async (_req: Request, res: Response) => {
  const rooms = await prisma.room.findMany({
    where: { isActive: true },
    include: { _count: { select: { players: true } } },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json(rooms.map((r: any) => ({
    code: r.code,
    name: r.name,
    playerCount: r._count.players,
    maxPlayers: r.maxPlayers,
    hasPassword: !!r.password,
  })));
});

router.get('/:code', authMiddleware, async (req: Request, res: Response) => {
  const room = await prisma.room.findUnique({
    where: { code: req.params.code },
    include: { players: { include: { user: { select: { username: true } } } }, settings: true },
  });
  if (!room) return res.status(404).json({ error: 'Room not found' });
  res.json(room);
});

router.post('/create', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { name, maxPlayers, password, settings } = req.body;
    const userId = (req as any).userId;

    // Get username for in-memory room
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { username: true } });

    const passwordHash = password ? await bcrypt.hash(password, 10) : null;
    const dbRoom = await prisma.room.create({
      data: {
        code: Math.random().toString(36).substring(2, 8).toUpperCase(),
        name: name || 'New Room',
        hostId: userId,
        maxPlayers: maxPlayers || 16,
        password: passwordHash,
        players: { create: { userId, color: '#4a9eff' } },
        settings: settings ? {
          create: {
            startingCash: settings.startingCash || 1500,
            turnTimer: settings.turnTimer || 60,
            auctionEnabled: settings.auctionEnabled ?? true,
            auctionTimerDuration: settings.auctionTimerDuration || 4,
            mortgagesEnabled: settings.mortgagesEnabled ?? true,
            jailEnabled: settings.jailEnabled ?? true,
            fastModeEnabled: settings.fastModeEnabled ?? false,
            mapId: settings.mapId || 'egypt',
            passGoSalary: settings.passGoSalary || 200,
            freeParkingPool: settings.freeParkingPool ?? true,
          },
        } : undefined,
      },
      include: { settings: true },
    });

    // Also add to in-memory rooms map so socket join-room finds it
    const roomSettings = settings ? {
      mapId: settings.mapId || 'egypt',
      startingCash: settings.startingCash || 1500,
      turnTimer: settings.turnTimer || 60,
      ...settings,
    } : {};

    rooms.set(dbRoom.code, {
      id: dbRoom.id,
      code: dbRoom.code,
      name: dbRoom.name,
      hostId: userId,
      passwordHash: passwordHash || undefined,
      settings: roomSettings,
      gameEngine: null,
      spectators: [],
      pendingPlayers: [],
      players: [{
        socketId: '',
        userId,
        username: user?.username || 'Player',
        isReady: false,
        color: '#4a9eff',
      }],
      playerIdMap: {},
    });

    console.log(`[ROOMS-API] Room ${dbRoom.code} created in DB and added to memory map (map size now: ${rooms.size})`);
    res.json(dbRoom);
  } catch (err) {
    console.error('Failed to create room:', err);
    res.status(500).json({ error: 'Failed to create room' });
  }
});

export default router;
