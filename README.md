# MobiTrace - SOTRA Bus Tracking PWA

Application PWA de suivi temps réel des bus SOTRA à Abidjan.

## Architecture

- **Backend**: NestJS + TypeScript
- **Frontend**: Vue 3 + TypeScript + Vite + Pinia
- **Database**: PostgreSQL + PostGIS
- **Cache/Queue**: Redis + BullMQ
- **Real-time**: Socket.IO (NestJS WebSocket Gateway)
- **Map**: MapLibre GL JS + OpenStreetMap
- **PWA**: Vite PWA / Workbox

## Structure

```
mobitrace/
├── backend/          # NestJS API
│   ├── src/
│   │   ├── app.module.ts
│   │   ├── main.ts
│   │   ├── common/       # Guards, filters, interceptors, validators
│   │   ├── infrastructure/  # DB, Redis, Queues
│   │   └── modules/      # Business modules
│   │       ├── lines/
│   │       ├── vehicles/
│   │       ├── sharing/
│   │       ├── positions/
│   │       ├── trip-monitoring/
│   │       ├── realtime/
│   │       └── notifications/
│   └── prisma/
│       ├── schema.prisma
│       └── seed.ts
│
├── frontend/         # Vue 3 PWA
│   ├── src/
│   │   ├── components/
│   │   ├── composables/
│   │   ├── router/
│   │   ├── services/
│   │   ├── stores/
│   │   ├── styles/
│   │   ├── types/
│   │   └── views/
│   └── vite.config.ts
│
└── docs/
    ├── cdc.md
    └── architecture.md
```

## Getting Started

### Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your database credentials
npx prisma migrate dev
npm run prisma:seed
npm run start:dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/lines` | List all SOTRA lines |
| `GET /api/lines/:id/route` | Get route for a line |
| `GET /api/vehicles/:id/position` | Get vehicle position |
| `POST /api/sharing/sessions` | Start sharing session |
| `POST /api/sharing/sessions/:id/position` | Share GPS position |
| `POST /api/sharing/sessions/:id/stop` | Stop sharing |
| `GET /api/sharing/sessions/:id` | Get session state |

## WebSocket Events

| Event | Description |
|-------|-------------|
| `bus.position.updated` | New validated position |
| `bus.position.expired` | Position expired |
| `sharing.trip.suspected_end` | Trip end suspected |
| `sharing.trip.terminus_reached` | Terminus reached |
| `sharing.session.stopped` | Session stopped |

## Environment Variables

### Backend (.env)
- `DATABASE_URL` - PostgreSQL connection string
- `REDIS_HOST`, `REDIS_PORT` - Redis connection
- `JWT_SECRET` - JWT signing secret
- `FRONTEND_URL` - Frontend URL for CORS

### Frontend (.env)
- `VITE_API_URL` - Backend API URL
- `VITE_WS_URL` - WebSocket URL
- `VITE_MAPTILER_KEY` - MapTiler API key (optional)