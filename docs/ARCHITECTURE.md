# Architecture Overview

## System Architecture

```
┌─────────────────────────────────────────┐
│         Frontend (Next.js)              │
│  React Components, Pages, State         │
└─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────┐
│      Backend API (Express/TypeScript)   │
│  REST API, Services, Repositories       │
└─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────┐
│         PostgreSQL (Prisma)              │
│  Database, Migrations, ORM              │
└─────────────────────────────────────────┘
```

## Project Structure

```
multi-pool-platform/
├── packages/
│   ├── backend/
│   │   ├── src/
│   │   │   ├── config/          # Configuration (env, database, logger)
│   │   │   ├── prisma/          # Prisma schema and migrations
│   │   │   ├── repositories/    # Data access layer
│   │   │   ├── services/        # Business logic
│   │   │   ├── dto/            # Data transfer objects & validation
│   │   │   ├── api/            # Express routes and middleware
│   │   │   └── utils/          # Utilities (errors, transactions)
│   │   └── package.json
│   └── frontend/
│       ├── src/
│       │   ├── app/            # Next.js app router pages
│       │   ├── components/     # React components
│       │   └── lib/           # Utilities, API client
│       └── package.json
└── package.json               # Monorepo root
```

## Key Design Principles

1. **Separation of Concerns**: Clear separation between data access (repositories), business logic (services), and API (routes)
2. **Type Safety**: TypeScript throughout, Zod for runtime validation
3. **Error Handling**: Centralized error handling with custom error classes
4. **Transaction Management**: Database transactions for critical operations
5. **Extensibility**: Easy to add new features without breaking existing code

## Technology Stack

- **Backend**: Express.js, TypeScript, Prisma, PostgreSQL
- **Frontend**: Next.js, React, TypeScript, Tailwind CSS
- **Monorepo**: pnpm workspaces
- **Validation**: Zod
- **Authentication**: JWT
- **Logging**: Winston

## API Structure

All API routes are prefixed with `/api/v1`:

- `/api/v1/auth` - Authentication
- `/api/v1/pools` - Pool management
- `/api/v1/securitizations` - Securitization management
- `/api/v1/subscriptions` - Subscription management
- `/api/v1/health` - Health checks

## Database Schema

See `packages/backend/prisma/schema.prisma` for the complete database schema.

Key entities:
- Users (with roles)
- Pools (loan pools)
- Loans (individual loans)
- Securitizations (tranche structures)
- Tranches (senior, mezzanine, junior)
- Subscriptions (investor subscriptions)
- Payments (payment tracking)
