# Multi-Pool Securitization Platform

A comprehensive platform for creating loan pools, structuring them into tranches (senior, mezzanine, junior), and enabling subscriptions.

## Architecture

- **Backend**: Express.js + TypeScript + PostgreSQL + Prisma
- **Frontend**: Next.js + TypeScript + React
- **Monorepo**: pnpm workspaces

## Quick Start

### Prerequisites

- Node.js >= 18
- pnpm >= 8
- Docker & Docker Compose

### Setup

1. **Install dependencies**
   ```bash
   pnpm install
   ```

2. **Start Docker services (PostgreSQL)**
   ```bash
   docker-compose up -d
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env - ensure DATABASE_URL and JWT secrets are set
   ```

4. **Run database migrations**
   ```bash
   cd packages/backend
   pnpm db:migrate
   # When prompted for migration name, use "init"
   ```

5. **Seed database (creates test users)**
   ```bash
   cd packages/backend
   pnpm db:seed
   ```

   Test users created:
   - `admin@multipool.com` / `password123` (Platform Admin)
   - `manager@multipool.com` / `password123` (Pool Manager)
   - `originator@multipool.com` / `password123` (Originator)
   - `investor@multipool.com` / `password123` (Investor)

6. **Start development servers**

   Backend:
   ```bash
   cd packages/backend
   pnpm dev
   ```
   Backend runs on: http://localhost:3001

   Frontend (in another terminal):
   ```bash
   cd packages/frontend
   pnpm dev
   ```
   Frontend runs on: http://localhost:3000

## Project Structure

```
multi-pool-platform/
├── packages/
│   ├── backend/          # Express API server
│   └── frontend/         # Next.js frontend
├── docker-compose.yml    # Local development services
└── README.md
```

## Development

- **Backend**: `pnpm --filter backend dev`
- **Frontend**: `pnpm --filter frontend dev`
- **Run tests**: `pnpm test`
- **Lint**: `pnpm lint`
- **Format**: `pnpm format`

## Documentation

- [Architecture](./docs/ARCHITECTURE.md)
- [API Documentation](./docs/API.md)
- [Feature Prioritization](./plans/feature_prioritization_analysis.md)

## License

Private
