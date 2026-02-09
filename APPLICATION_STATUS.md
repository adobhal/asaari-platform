# Application Status

## ✅ Application Restarted Successfully

**Date**: February 6, 2026

### Services Running

1. **Docker PostgreSQL** ✅
   - Container: `multi-pool-postgres`
   - Port: `5432`
   - Status: Running

2. **Backend Server** ✅
   - Port: `3001`
   - Health Check: `http://localhost:3001/api/v1/health`
   - Logs: `/tmp/backend.log`

3. **Frontend Server** ✅
   - Port: `3000` (or next available)
   - URL: `http://localhost:3000`
   - Logs: `/tmp/frontend.log`
   - Note: If port 3000 is in use, Next.js will use 3001, 3002, etc.

### Access URLs

- **Frontend**: http://localhost:3000 (check logs if port differs)
- **Backend API**: http://localhost:3001/api/v1
- **Health Check**: http://localhost:3001/api/v1/health

**Note**: Check `/tmp/frontend.log` to see which port the frontend is actually using.

### Test Users

All users have password: `password123`

| Email | Role |
|-------|------|
| admin@multipool.com | PLATFORM_ADMIN |
| manager@multipool.com | POOL_MANAGER |
| originator@multipool.com | ORIGINATOR |
| fundmanager@multipool.com | FUND_MANAGER |
| investor@multipool.com | INVESTOR |

### Quick Commands

**View Backend Logs**:
```bash
tail -f /tmp/backend.log
```

**View Frontend Logs**:
```bash
tail -f /tmp/frontend.log
```

**Stop Servers**:
```bash
pkill -f "tsx watch src/server.ts"
pkill -f "next dev"
docker-compose down
```

**Restart Everything**:
```bash
./start-app.sh
```

### Database Status

- Schema: Pushed ✅
- Seed: Run manually if needed (`pnpm db:seed` in `packages/backend`)

### Next Steps

1. Open http://localhost:3000 in your browser
2. Login with any test user credentials
3. Test role-based access and features
