# 🚀 Quick Start Guide

## Application is Starting!

I've started the backend and frontend servers for you. Here's what you need to know:

---

## ⚠️ Important: Docker Required

**Docker Desktop must be running** for the database to work. 

### To Start Docker:
1. Open Docker Desktop application
2. Wait for it to fully start (whale icon in menu bar)
3. The database will connect automatically

---

## 🌐 Access the Application

Once Docker is running and servers are ready:

- **Frontend (UI):** http://localhost:3000
- **Backend API:** http://localhost:3001/api/v1
- **Health Check:** http://localhost:3001/health

---

## 📋 Test Users

After the database is seeded, login with:

| Email | Password | Role |
|-------|----------|------|
| admin@multipool.com | password123 | Platform Admin |
| investor@multipool.com | password123 | Investor |
| manager@multipool.com | password123 | Pool Manager |

---

## 🔧 Server Status

**Backend Server:**
- Port: 3001
- Status: Starting...
- Check: http://localhost:3001/health

**Frontend Server:**
- Port: 3000  
- Status: Starting...
- Check: http://localhost:3000

---

## 🛑 To Stop Servers

Press `Ctrl+C` in the terminal, or:

```bash
# Find and kill processes
lsof -ti:3001 | xargs kill -9
lsof -ti:3000 | xargs kill -9
```

---

## 📝 First Time Setup

If you haven't set up the database yet:

```bash
# 1. Start Docker Desktop first!

# 2. Start database
docker-compose up -d

# 3. Run migrations
cd packages/backend
pnpm db:migrate

# 4. Seed database
pnpm db:seed
```

---

## ✨ What You'll See

The application features:

1. **Landing Page** - Welcome screen with login/register
2. **Dashboard** - User dashboard after login
3. **Pools** - Create and manage loan pools
4. **Securitizations** - Structure pools into tranches
5. **Subscriptions** - Subscribe to tranches as an investor
6. **Enhanced UI** - Beautiful dark theme matching BTC-ABS spec

---

## 🎨 UI Features

- Dark theme optimized for financial data
- Color-coded tranches (Senior=Blue, Mezzanine=Purple, Junior=Gold)
- Professional tables and forms
- Responsive design
- Smooth transitions and hover states

---

**Servers are starting in the background. Check the URLs above in a few seconds!**
