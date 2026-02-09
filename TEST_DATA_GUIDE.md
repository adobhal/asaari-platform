# 🎯 Test Data Guide

## 📊 What's Been Created

### 👥 Users (8 total)

| Email | Role | Password | Purpose |
|-------|------|----------|---------|
| admin@multipool.com | Platform Admin | password123 | Full system access |
| manager@multipool.com | Pool Manager | password123 | Created Pool 1 & 3 |
| manager2@multipool.com | Pool Manager | password123 | Created Pool 3 |
| originator@multipool.com | Originator | password123 | Created Pool 2 |
| originator2@multipool.com | Originator | password123 | Available for testing |
| investor@multipool.com | Investor | password123 | Has active subscriptions |
| investor2@multipool.com | Investor | password123 | Has subscriptions (1 pending) |
| fundmanager@multipool.com | Fund Manager | password123 | Has mezzanine subscription |

### 💰 Pools (3 total)

#### Pool 1: BTC Lending Pool #1
- **Status**: ACTIVE
- **Originator**: manager@multipool.com
- **Total Principal**: $165,000
- **Loans**: 5 loans
- **Marketplace**: ✅ Visible
- **Description**: Bitcoin collateralized lending pool

**Loans in Pool 1:**
- Loan 1: $50,000 @ 5% (70% LTV)
- Loan 2: $30,000 @ 6% (75% LTV)
- Loan 3: $20,000 @ 4.5% (65% LTV)
- Loan 4: $40,000 @ 5.5% (72% LTV)
- Loan 5: $25,000 @ 4.8% (68% LTV)

#### Pool 2: Ethereum Lending Pool #1
- **Status**: DRAFT
- **Originator**: originator@multipool.com
- **Total Principal**: $125,000
- **Loans**: 2 loans
- **Marketplace**: ❌ Not visible
- **Description**: Ethereum collateralized loans for DeFi participants

**Loans in Pool 2:**
- Loan 1: $75,000 @ 6.5% (80% LTV)
- Loan 2: $50,000 @ 7% (75% LTV)

#### Pool 3: Mixed Crypto Lending Pool
- **Status**: ACTIVE
- **Originator**: manager2@multipool.com
- **Total Principal**: $240,000
- **Loans**: 3 loans
- **Marketplace**: ✅ Visible
- **Description**: Diversified crypto collateral pool

**Loans in Pool 3:**
- Loan 1: $100,000 @ 5.5%
- Loan 2: $80,000 @ 6%
- Loan 3: $60,000 @ 5%

### 🏗️ Securitizations (2 total)

#### Securitization 1: BTC Pool #1 Securitization
- **Pool**: BTC Lending Pool #1
- **Status**: OPEN (accepting subscriptions)
- **Total Capital**: $160,000
- **Marketplace**: ✅ Visible

**Tranche Structure:**
- **Senior**: $120,000 @ 4% coupon
  - Funded: $80,000 (66.7%)
  - Remaining: $40,000
- **Mezzanine**: $30,000 @ 8% coupon
  - Funded: $15,000 (50%)
  - Remaining: $15,000
- **Junior**: $10,000 @ 0% coupon
  - Funded: $5,000 (50%)
  - Remaining: $5,000

**Subscriptions:**
- ✅ Investor 1 → Senior: $50,000 (CONFIRMED)
- ✅ Investor 2 → Senior: $30,000 (CONFIRMED)
- ✅ Fund Manager → Mezzanine: $15,000 (CONFIRMED)
- ✅ Investor 1 → Junior: $5,000 (CONFIRMED)
- ⏳ Investor 2 → Mezzanine: $10,000 (PENDING)

#### Securitization 2: Mixed Crypto Pool Securitization
- **Pool**: Mixed Crypto Lending Pool
- **Status**: OPEN
- **Total Capital**: $240,000
- **Marketplace**: ✅ Visible

**Tranche Structure:**
- **Senior**: $180,000 @ 4.5% coupon
  - Funded: $100,000 (55.6%)
  - Remaining: $80,000
- **Mezzanine**: $40,000 @ 9% coupon
  - Funded: $0 (0%)
  - Remaining: $40,000
- **Junior**: $20,000 @ 0% coupon
  - Funded: $0 (0%)
  - Remaining: $20,000

**Subscriptions:**
- ✅ Investor 1 → Senior: $100,000 (CONFIRMED)

### 💳 Payments (5 total)

- ✅ Payment 1: $50,000 (WIRE) - CONFIRMED
- ✅ Payment 2: $30,000 (ACH) - CONFIRMED
- ✅ Payment 3: $15,000 (WIRE) - CONFIRMED
- ✅ Payment 4: $5,000 (CRYPTO) - CONFIRMED
- ⏳ Payment 5: $10,000 (WIRE) - PENDING

### 🔔 Notifications (3 total)

- Investor 1: Subscription confirmed notification
- Investor 2: Payment pending notification
- Manager 1: Pool updated notification

## 🎮 How to Explore

### As Pool Manager (manager@multipool.com)

1. **Login** → See dashboard
2. **View Pools** → See "BTC Lending Pool #1" and "Mixed Crypto Lending Pool"
3. **Open Pool 1** → See 5 loans, metrics, and "Create Securitization" button
4. **View Securitizations** → See both securitizations with funding progress

### As Investor (investor@multipool.com)

1. **Login** → See dashboard
2. **View Securitizations** → See both securitizations
3. **Open Securitization 1** → See:
   - Senior tranche: 66.7% funded (can subscribe to remaining $40k)
   - Mezzanine tranche: 50% funded (can subscribe to remaining $15k)
   - Junior tranche: 50% funded (can subscribe to remaining $5k)
4. **Subscribe** → Click "Subscribe" on any tranche

### As Originator (originator@multipool.com)

1. **Login** → See dashboard
2. **View Pools** → See "Ethereum Lending Pool #1" (DRAFT status)
3. **Open Pool** → Can add more loans or create securitization
4. **Create Securitization** → Structure the ETH pool

### As Fund Manager (fundmanager@multipool.com)

1. **Login** → See dashboard
2. **View Securitizations** → See marketplace-visible securitizations
3. **Subscribe** → Can subscribe to any tranche

## 🔍 Key Features to Test

1. **Pool Metrics**: Check calculated metrics (weighted avg rate, avg LTV)
2. **Funding Progress**: See tranche funding bars update
3. **Subscription Validation**: Try subscribing more than remaining capacity
4. **Role-Based Access**: Login as different roles and see different views
5. **Payment Confirmation**: As admin/manager, confirm pending payments

## 📈 Data Statistics

- **Total Pool Principal**: $530,000
- **Total Securitization Capital**: $400,000
- **Total Subscribed**: $205,000
- **Active Users**: 8
- **Active Pools**: 2 (1 draft)
- **Open Securitizations**: 2

Enjoy exploring! 🚀
