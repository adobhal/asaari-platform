# API Documentation

Base URL: `http://localhost:3001/api/v1`

## Authentication

### Register
```http
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "role": "INVESTOR" // PLATFORM_ADMIN | POOL_MANAGER | ORIGINATOR | FUND_MANAGER | INVESTOR
}
```

### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}

Response:
{
  "user": { "id": "...", "email": "...", "role": "..." },
  "tokens": {
    "accessToken": "...",
    "refreshToken": "..."
  }
}
```

### Get Current User
```http
GET /auth/me
Authorization: Bearer <accessToken>
```

### Refresh Token
```http
POST /auth/refresh
Content-Type: application/json

{
  "refreshToken": "..."
}
```

## Pools

### Create Pool
```http
POST /pools
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "name": "BTC Lending Pool 1",
  "description": "Bitcoin collateralized loans",
  "collateralType": "BTC",
  "tags": ["crypto", "btc"]
}
```

### Get Pool
```http
GET /pools/:id
Authorization: Bearer <accessToken>
```

### List Pools
```http
GET /pools?status=ACTIVE&marketplace=true&skip=0&take=20
Authorization: Bearer <accessToken>
```

### Update Pool
```http
PUT /pools/:id
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "name": "Updated Pool Name",
  "description": "Updated description"
}
```

### Upload Loans
```http
POST /pools/:id/loans/upload
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "loans": [
    {
      "principal": 10000,
      "rateBps": 500, // 5% = 500 basis points
      "ltvBps": 7000, // 70% = 7000 basis points
      "collateralSats": 1000000
    }
  ]
}
```

## Securitizations

### Create Securitization
```http
POST /securitizations
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "poolId": "pool_...",
  "name": "Securitization 1",
  "seniorCapital": 8000,
  "mezzanineCapital": 1500,
  "juniorCapital": 500,
  "seniorCouponBps": 400, // 4%
  "mezzanineCouponBps": 800, // 8%
  "reserveTopupPct": 0.05, // 5%
  "reserveCapPct": 0.10 // 10%
}
```

### Get Securitization
```http
GET /securitizations/:id
Authorization: Bearer <accessToken>
```

### List Securitizations
```http
GET /securitizations?poolId=...&status=OPEN&marketplace=true
Authorization: Bearer <accessToken>
```

### Connect to Marketplace
```http
POST /securitizations/:id/marketplace/connect
Authorization: Bearer <accessToken>
```

## Subscriptions

### Create Subscription
```http
POST /subscriptions
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "securitizationId": "sec_...",
  "trancheId": "tranche_...",
  "address": "0x...",
  "amount": 1000,
  "paymentMethod": "WIRE",
  "paymentDetails": {}
}
```

### Get Subscription
```http
GET /subscriptions/:id
Authorization: Bearer <accessToken>
```

### List Subscriptions
```http
GET /subscriptions?securitizationId=...&status=CONFIRMED
Authorization: Bearer <accessToken>
```

### Confirm Payment
```http
POST /subscriptions/payments/confirm
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "paymentId": "pay_..."
}
```

## Health

### Health Check
```http
GET /health
```

### Database Health
```http
GET /health/db
```
