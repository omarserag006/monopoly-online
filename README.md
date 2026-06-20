# Royal Trade

A fully-featured multiplayer property-trading board game inspired by RichUp.io, built from scratch with modern web technologies.

## Architecture

```
royal-trade/
├── client/                 # React + Vite + TypeScript + Tailwind
│   ├── src/
│   │   ├── components/
│   │   │   ├── board/      # Game board UI
│   │   │   ├── lobby/      # Lobby and room UI
│   │   │   └── ui/         # Shared UI components
│   │   ├── store/          # Zustand state management
│   │   ├── types/          # TypeScript type definitions
│   │   └── utils/          # Socket client, helpers
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── package.json
├── server/                 # Node.js + Express + Socket.io + Prisma
│   ├── src/
│   │   ├── game/           # Server-authoritative game engine
│   │   │   ├── engine.ts   # Core game logic
│   │   │   ├── maps.ts     # Board data (4 maps)
│   │   │   ├── treasures.ts # 105 treasure cards
│   │   │   └── types.ts    # Game types
│   │   ├── socket/         # WebSocket handlers
│   │   ├── routes/         # REST API (auth, rooms, profile)
│   │   ├── middleware/     # Auth middleware
│   │   ├── prisma/         # Schema + migrations
│   │   └── index.ts        # Server entry
│   ├── prisma/
│   ├── Dockerfile
│   └── package.json
├── docker/                 # Docker + Nginx config
│   ├── docker-compose.yml
│   ├── Dockerfile.client
│   └── nginx.conf
└── package.json
```

## Tech Stack

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, Framer Motion, Zustand, Socket.io Client, Lucide React
- **Backend:** Node.js, Express, Socket.io, TypeScript
- **Database:** PostgreSQL, Prisma ORM
- **Deployment:** Docker, Nginx

## Features

### Maps
1. **Royal Egypt** - Egyptian cities with EL SALAM and FAISAL as premium properties ($400, rent up to $7,500)
2. **World Capitals** - Global cities (New York, London, Dubai, Tokyo as premium)
3. **Gulf States** - GCC cities (Dubai, Riyadh as premium)
4. **Ancient Egypt** - Pharaoh-themed locations (Great Pyramid, Sphinx as premium)

### Gameplay
- 2-8 player multiplayer with real-time socket communication
- Server-authoritative game engine (anti-cheat)
- Dice rolling with doubles detection (3 doubles = jail)
- Property buying, selling, and auctions
- Full color-set ownership required for building
- Building progression: House 1-4 -> Hotel
- Rent collection with monopoly bonuses
- Mortgage and unmortgage system
- Player-to-player trading (properties + cash)
- Bankruptcy system with debt management
- 105 unique treasure cards with positive/negative effects
- Chance cards
- Jail (escape via doubles or payment)
- Free Parking bonus pool
- Pass GO salary

### Lobby System
- Public and private rooms with 6-character codes
- Up to 8 players per room
- Ready system before game start
- Host controls (game settings, map selection)
- Chat system
- Spectator support

### Economy
- Configurable starting cash ($1000-$2500)
- Income multiplier for game speed adjustment
- Turn timer (configurable)
- Toggle: Auctions, Mortgages, Jail, Fast Mode, Free Parking pool

### Treasures (105 Cards)
- Categories: Wealth, Penalty, Building, Social, Rare
- Egyptian-themed: Pharaoh's Treasure, Nile Flood, Tourism Boom
- Effects range from -$400 to +$600

### Skins
- Royal Egypt (default dark theme)
- Pharaoh Gold
- Neon Cairo
- Midnight Sapphire

## Quick Start

### Development

```bash
# Install dependencies
npm run install:all

# Start PostgreSQL (or use docker)
# Ensure PostgreSQL is running on localhost:5432

# Run database migrations
npm run db:migrate

# Start dev servers (client + server)
npm run dev
```

Client runs on http://localhost:5173, Server on http://localhost:3001.

### Docker

```bash
npm run docker:build
npm run docker:up
```

## API Endpoints

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `GET /api/rooms` - List public rooms
- `POST /api/rooms/create` - Create room
- `GET /api/rooms/:code` - Get room details
- `GET /api/profile/leaderboard` - Leaderboard
- `GET /api/maps` - List available maps
- `GET /api/health` - Health check

## WebSocket Events

### Client -> Server
- `join-lobby` - Join main lobby
- `create-room` - Create a new room
- `join-room` - Join a room by code
- `toggle-ready` - Toggle ready state
- `start-game` - Start the game (host only)
- `roll-dice` - Roll dice (current player)
- `buy-property` - Buy current property
- `build-house` - Build a house/hotel
- `mortgage` - Mortgage a property
- `end-turn` - End current turn
- `chat-message` - Send chat message

### Server -> Client
- `room-joined` - Successfully joined a room
- `player-joined` - Player joined room
- `players-update` - Player list updated
- `game-started` - Game has started
- `game-state` - Current game state
- `dice-result` - Dice roll result
- `game-events` - Game events (moves, purchases, etc.)
- `game-log` - Game log entries
- `game-over` - Game ended
- `chat` - Chat message
- `error` - Error message
