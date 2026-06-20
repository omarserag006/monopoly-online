import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../index';
import { getMap } from '../game/maps';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'royal-trade-secret-key';

function auth(req: Request, res: Response, next: any) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    (req as any).userId = decoded.userId;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

router.get('/', auth, async (req: Request, res: Response) => {
  const userId = (req as any).userId;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      statistics: true,
      achievements: true,
    },
  });
  if (!user) return res.status(404).json({ error: 'Not found' });

  // Calculate level info
  const xpForNextLevel = user.level * 500;
  const xpInCurrent = user.xp % 500;

  res.json({
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    xp: user.xp,
    level: user.level,
    coins: user.coins,
    xpForNextLevel,
    xpInCurrent,
    statistics: user.statistics,
    achievements: user.achievements,
  });
});

router.get('/leaderboard', async (_req: Request, res: Response) => {
  const top = await prisma.user.findMany({
    orderBy: { xp: 'desc' },
    take: 100,
    select: {
      id: true, username: true, xp: true, level: true, coins: true,
      statistics: true,
    },
  });
  res.json(top);
});

router.get('/achievements', auth, async (req: Request, res: Response) => {
  const userId = (req as any).userId;
  const achievements = await prisma.userAchievement.findMany({
    where: { userId },
    orderBy: { unlockedAt: 'desc' },
  });
  res.json(achievements);
});

router.get('/history', auth, async (req: Request, res: Response) => {
  const userId = (req as any).userId;
  const games = await prisma.game.findMany({
    where: { players: { some: { userId } } },
    include: {
      players: { include: { user: { select: { username: true } } } },
    },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });
  res.json(games);
});

router.get('/achievements/check', auth, async (req: Request, res: Response) => {
  const userId = (req as any).userId;
  const awarded: string[] = [];

  try {
    const stats = await prisma.statistics.findUnique({ where: { userId } });
    const games = await prisma.game.findMany({
      where: { players: { some: { userId } }, status: 'COMPLETED' },
      include: { players: true, properties: true },
    });

    // FIRST_WIN
    if (stats && stats.wins >= 1) {
      const existing = await prisma.userAchievement.findUnique({
        where: { userId_achievement: { userId, achievement: 'FIRST_WIN' } },
      });
      if (!existing) {
        await prisma.userAchievement.create({ data: { userId, achievement: 'FIRST_WIN' } });
        awarded.push('FIRST_WIN');
      }
    }

    // MILLIONAIRE
    if (stats && stats.peakNetWorth >= 10000) {
      const existing = await prisma.userAchievement.findUnique({
        where: { userId_achievement: { userId, achievement: 'MILLIONAIRE' } },
      });
      if (!existing) {
        await prisma.userAchievement.create({ data: { userId, achievement: 'MILLIONAIRE' } });
        awarded.push('MILLIONAIRE');
      }
    }

    // SURVIVOR
    const survivedGame = games.some((g: any) =>
      g.players.some((p: any) => p.userId === userId && !p.bankrupt)
    );
    if (survivedGame) {
      const existing = await prisma.userAchievement.findUnique({
        where: { userId_achievement: { userId, achievement: 'SURVIVOR' } },
      });
      if (!existing) {
        await prisma.userAchievement.create({ data: { userId, achievement: 'SURVIVOR' } });
        awarded.push('SURVIVOR');
      }
    }

    // HIGH_ROLLER
    if (stats && stats.doubleRolls > 0) {
      const existing = await prisma.userAchievement.findUnique({
        where: { userId_achievement: { userId, achievement: 'HIGH_ROLLER' } },
      });
      if (!existing) {
        await prisma.userAchievement.create({ data: { userId, achievement: 'HIGH_ROLLER' } });
        awarded.push('HIGH_ROLLER');
      }
    }

    // Check per-game achievements
    const seenAchievements = new Set<string>();
    for (const game of games) {
      const myPlayer = (game as any).players.find((p: any) => p.userId === userId);
      if (!myPlayer) continue;
      const ownedProps = (game as any).properties.filter((p: any) => p.ownerId === myPlayer.id);

      // PROPERTY_MAGNATE
      if (!seenAchievements.has('PROPERTY_MAGNATE') && ownedProps.length >= 3) {
        const existing = await prisma.userAchievement.findUnique({
          where: { userId_achievement: { userId, achievement: 'PROPERTY_MAGNATE' } },
        });
        if (!existing) {
          await prisma.userAchievement.create({ data: { userId, achievement: 'PROPERTY_MAGNATE' } });
          awarded.push('PROPERTY_MAGNATE');
          seenAchievements.add('PROPERTY_MAGNATE');
        }
      }

      // HOTEL_KING
      if (!seenAchievements.has('HOTEL_KING') && ownedProps.some((p: any) => p.houses >= 4)) {
        const existing = await prisma.userAchievement.findUnique({
          where: { userId_achievement: { userId, achievement: 'HOTEL_KING' } },
        });
        if (!existing) {
          await prisma.userAchievement.create({ data: { userId, achievement: 'HOTEL_KING' } });
          awarded.push('HOTEL_KING');
          seenAchievements.add('HOTEL_KING');
        }
      }

      // MONOPOLIST
      if (!seenAchievements.has('MONOPOLIST')) {
        const mapData = getMap((game as any).mapId);
        const ownedSpaceIds = new Set(ownedProps.map((p: any) => p.spaceId));
        for (const group of mapData.colorGroups) {
          const groupSpaces = mapData.spaces.filter(
            (s: any) => s.type === 'property' && s.group === group.id
          );
          if (groupSpaces.length === 0) continue;
          if (groupSpaces.every((s: any) => ownedSpaceIds.has(s.id))) {
            const existing = await prisma.userAchievement.findUnique({
              where: { userId_achievement: { userId, achievement: 'MONOPOLIST' } },
            });
            if (!existing) {
              await prisma.userAchievement.create({ data: { userId, achievement: 'MONOPOLIST' } });
              awarded.push('MONOPOLIST');
              seenAchievements.add('MONOPOLIST');
            }
            break;
          }
        }
      }

      if (seenAchievements.has('PROPERTY_MAGNATE') && seenAchievements.has('HOTEL_KING') && seenAchievements.has('MONOPOLIST')) {
        break;
      }
    }

    res.json({ awarded });
  } catch (err) {
    console.error('Achievement check error:', err);
    res.status(500).json({ error: 'Failed to check achievements' });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.params.id },
    select: {
      id: true, username: true, xp: true, level: true, coins: true,
      statistics: true, achievements: true,
    },
  });
  if (!user) return res.status(404).json({ error: 'Not found' });
  res.json(user);
});

export default router;
