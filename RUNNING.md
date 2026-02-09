# 🎉 Platform is Running!

## ✅ Status

- ✅ PostgreSQL: Running on port 5432
- ✅ Backend API: Running on http://localhost:3001
- ✅ Frontend: Running on http://localhost:3000
- ✅ Database: Migrated and seeded with test users

## 🌐 Access the Platform

**Open in your browser:**
👉 **http://localhost:3000**

## 🔑 Test Accounts

You can login with any of these accounts:

| Role | Email | Password |
|------|-------|----------|
| **Platform Admin** | admin@multipool.com | password123 |
| **Pool Manager** | manager@multipool.com | password123 |
| **Originator** | originator@multipool.com | password123 |
| **Investor** | investor@multipool.com | password123 |

## 🚀 Try It Out!

### As a Pool Manager/Originator:

1. **Login** → Use `manager@multipool.com` / `password123`
2. **Create Pool** → Dashboard → Create Pool
   - Name: "BTC Lending Pool 1"
   - Collateral: BTC
3. **Add Loans** → Open pool → Click "Add Loan"
   - Principal: 10000
   - Rate: 500 (5%)
   - LTV: 7000 (70%)
4. **Create Securitization** → From pool page
   - Senior: $8,000 (4% coupon)
   - Mezzanine: $1,500 (8% coupon)
   - Junior: $500
5. **Connect to Marketplace** → Makes it visible to investors

### As an Investor:

1. **Login** → Use `investor@multipool.com` / `password123`
2. **View Securitizations** → Dashboard → Securitizations
3. **Subscribe** → Open securitization → Click "Subscribe" on a tranche
   - Enter wallet address
   - Enter amount
   - Select payment method

## 📡 API Endpoints

You can also test the API directly:

```bash
# Health check
curl http://localhost:3001/api/v1/health

# Login
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"manager@multipool.com","password":"password123"}'
```

## 🛑 Stop Servers

Press `Ctrl+C` in the terminal windows where servers are running.

To stop PostgreSQL:
```bash
docker-compose down
```

## 📝 Next Steps

- Explore the UI and create your first pool
- Try the securitization flow
- Test subscriptions as an investor
- Check the API responses in browser dev tools

Enjoy exploring your platform! 🎊
