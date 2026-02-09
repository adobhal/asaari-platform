# Starting the Application Locally

## Quick Start

### Option 1: Use the Startup Script (Recommended)

```bash
./start-app.sh
```

This will:
1. Start Docker services (PostgreSQL)
2. Start the backend server (port 3001)
3. Start the frontend server (port 3000)

### Option 2: Manual Start

#### 1. Start Docker Services

```bash
# Start PostgreSQL
docker-compose up -d

# Verify it's running
docker-compose ps
```

#### 2. Start Backend Server

```bash
cd packages/backend
pnpm dev
```

Backend will run on: **http://localhost:3001**

#### 3. Start Frontend Server (in a new terminal)

```bash
cd packages/frontend
pnpm dev
```

Frontend will run on: **http://localhost:3000**

---

## Access the Application

- **Frontend UI:** http://localhost:3000
- **Backend API:** http://localhost:3001/api/v1
- **API Health Check:** http://localhost:3001/health

---

## Test Users

After running the seed script (`pnpm db:seed`), you can login with:

| Email | Password | Role |
|-------|----------|------|
| admin@multipool.com | password123 | Platform Admin |
| manager@multipool.com | password123 | Pool Manager |
| originator@multipool.com | password123 | Originator |
| investor@multipool.com | password123 | Investor |

---

## First Time Setup

If this is your first time running the application:

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Set up environment variables:**
   ```bash
   # Backend
   cd packages/backend
   cp .env.example .env
   # Edit .env if needed
   
   # Frontend
   cd ../frontend
   cp .env.local.example .env.local
   ```

3. **Start Docker:**
   ```bash
   docker-compose up -d
   ```

4. **Run database migrations:**
   ```bash
   cd packages/backend
   pnpm db:migrate
   ```

5. **Seed the database:**
   ```bash
   pnpm db:seed
   ```

6. **Start the servers:**
   ```bash
   # Terminal 1 - Backend
   cd packages/backend
   pnpm dev
   
   # Terminal 2 - Frontend
   cd packages/frontend
   pnpm dev
   ```

---

## Troubleshooting

### Docker Not Running
- Start Docker Desktop
- Wait for it to fully start
- Try again

### Port Already in Use
- Backend (3001): `lsof -ti:3001 | xargs kill -9`
- Frontend (3000): `lsof -ti:3000 | xargs kill -9`

### Database Connection Error
- Check Docker is running: `docker ps`
- Check PostgreSQL container: `docker-compose ps`
- Restart Docker services: `docker-compose restart`

### Environment Variables Missing
- Ensure `.env` file exists in `packages/backend/`
- Check `.env.example` for required variables

---

## Stopping the Application

1. **Stop servers:** Press `Ctrl+C` in each terminal
2. **Stop Docker:** `docker-compose down`

---

## Development URLs

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:3001/api/v1
- **Health Check:** http://localhost:3001/health
- **Database Health:** http://localhost:3001/api/v1/health/db

---

## Next Steps

1. Open http://localhost:3000 in your browser
2. Login with one of the test users
3. Explore the securitization platform!
