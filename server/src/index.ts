import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { PrismaClient } from '@prisma/client';
import path from 'path';
import dotenv from 'dotenv';
import { setupSocketHandlers } from './socket/handlers';
import { restoreActiveGames } from './persistence';
import authRoutes from './routes/auth';
import roomRoutes from './routes/rooms';
import profileRoutes from './routes/profile';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const CLIENT_ORIGIN = process.env.CLIENT_URL || (process.env.NODE_ENV === 'production' ? true : 'http://localhost:5173');

const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_ORIGIN,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingInterval: 10000,
  pingTimeout: 5000,
});

export const prisma = new PrismaClient();

app.use(cors({
  origin: CLIENT_ORIGIN,
  credentials: true,
}));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/profile', profileRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

app.get('/api/maps', (_req, res) => {
  const { MAPS } = require('./game/maps');
  res.json(Object.values(MAPS).map((m: any) => ({
    id: m.id,
    name: m.name,
    flag: m.flag,
    description: m.description,
  })));
});

// Serve client build in production
const clientDist = path.join(__dirname, '../../client/dist');
app.use(express.static(clientDist));
app.get('*', (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

setupSocketHandlers(io);

restoreActiveGames().then(() => {
  console.log('Crash recovery complete');
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
