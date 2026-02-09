# 🚀 Quick Start Guide - Run Locally

## Step 1: Start Docker

**Option A: Start Docker Desktop**
- Open Docker Desktop application
- Wait for it to fully start (whale icon in menu bar)

**Option B: Command Line**
```bash
open -a Docker
```

Then start PostgreSQL:
```bash
docker-compose up -d
```

## Step 2: Set Up Database

```bash
cd packages/backend
pnpm db:migrate
# When prompted, name: init

pnpm db:seed
```

## Step 3: Start Backend Server

**Terminal 1:**
```bash
cd packages/backend
pnpm dev
```

Backend will run on: **http://localhost:3001**

## Step 4: Start Frontend Server

**Terminal 2:**
```bash
cd packages/frontend
pnpm dev
```

Frontend will run on: **http://localhost:3000**

## Step 5: Open in Browser

Open: **http://localhost:3000**

## Test Accounts

- **Manager**: `manager@multipool.com` / `password123`
- **Originator**: `originator@multipool.com` / `password123`
- **Investor**: `investor@multipool.com` / `password123`
- **Admin**: `admin@multipool.com` / `password123`

## Quick Test Flow

1. Login as Manager → Create Pool → Add Loans → Create Securitization
2. Login as Investor → Browse → Subscribe to Tranche

## Troubleshooting

**Docker not running?**
```bash
docker-compose up -d
docker ps  # Should show postgres container
```

**Database connection error?**
- Check Docker is running: `docker ps`
- Check DATABASE_URL in `.env`
- Restart PostgreSQL: `docker-compose restart`

**Port already in use?**
- Backend: Change PORT in `.env`
- Frontend: Change port in `packages/frontend/package.json`
