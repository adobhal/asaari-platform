# Demo Data Summary

## ✅ Demo Data Successfully Added

The database has been seeded with comprehensive demo data including test pools and detailed loan book information.

## 📊 Pools Created (5 Total)

### 1. BTC Lending Pool #1
- **Status**: ACTIVE
- **Originator**: manager@multipool.com
- **Total Principal**: $270,000
- **Number of Loans**: 8 loans
- **Marketplace**: ✅ Visible
- **Description**: Bitcoin collateralized lending pool with high-quality borrowers

**Loan Book Details:**
- Loan 1: $50,000 @ 5.0% (70% LTV) - 10 BTC collateral
- Loan 2: $30,000 @ 6.0% (75% LTV) - 6 BTC collateral
- Loan 3: $20,000 @ 4.5% (65% LTV) - 5 BTC collateral
- Loan 4: $40,000 @ 5.5% (72% LTV) - 8 BTC collateral
- Loan 5: $25,000 @ 4.8% (68% LTV) - 5.5 BTC collateral
- Loan 6: $35,000 @ 5.2% (71% LTV) - 7 BTC collateral
- Loan 7: $28,000 @ 4.9% (69% LTV) - 6 BTC collateral
- Loan 8: $42,000 @ 5.6% (73% LTV) - 8.5 BTC collateral

**Metrics:**
- Average Loan Size: $33,750
- Weighted Average Rate: ~5.2%
- Average LTV: ~70.4%

### 2. Ethereum Lending Pool #1
- **Status**: DRAFT
- **Originator**: originator@multipool.com
- **Total Principal**: $125,000
- **Number of Loans**: 2 loans
- **Marketplace**: ❌ Not visible
- **Description**: Ethereum collateralized loans for DeFi participants

**Loan Book Details:**
- Loan 1: $75,000 @ 6.5% (80% LTV)
- Loan 2: $50,000 @ 7.0% (75% LTV)

### 3. Mixed Crypto Lending Pool
- **Status**: ACTIVE
- **Originator**: manager2@multipool.com
- **Total Principal**: $460,000
- **Number of Loans**: 6 loans
- **Marketplace**: ✅ Visible
- **Description**: Diversified crypto collateral pool

**Loan Book Details:**
- Loan 1: $100,000 @ 5.5% (70% LTV)
- Loan 2: $80,000 @ 6.0% (72% LTV)
- Loan 3: $60,000 @ 5.0% (68% LTV)
- Loan 4: $75,000 @ 5.8% (71% LTV)
- Loan 5: $90,000 @ 6.2% (74% LTV)
- Loan 6: $55,000 @ 5.4% (69% LTV)

**Metrics:**
- Average Loan Size: $76,667
- Weighted Average Rate: ~5.7%
- Average LTV: ~70.7%

### 4. Premium BTC Institutional Pool ⭐ NEW
- **Status**: ACTIVE
- **Originator**: manager@multipool.com
- **Total Principal**: $900,000
- **Number of Loans**: 4 loans
- **Marketplace**: ✅ Visible
- **Description**: High-value Bitcoin collateralized loans for institutional borrowers

**Loan Book Details:**
- Loan 1: $250,000 @ 4.5% (65% LTV) - 50 BTC collateral
- Loan 2: $180,000 @ 4.2% (62% LTV) - 36 BTC collateral
- Loan 3: $320,000 @ 4.8% (68% LTV) - 64 BTC collateral
- Loan 4: $150,000 @ 4.0% (60% LTV) - 30 BTC collateral

**Metrics:**
- Average Loan Size: $225,000
- Weighted Average Rate: ~4.5%
- Average LTV: ~63.8%
- Total Collateral Value: ~$180,000,000 (180 BTC)

### 5. DeFi Yield Generation Pool ⭐ NEW
- **Status**: ACTIVE
- **Originator**: originator2@multipool.com
- **Total Principal**: $480,000
- **Number of Loans**: 5 loans
- **Marketplace**: ✅ Visible
- **Description**: Diversified DeFi lending pool with yield optimization strategies

**Loan Book Details:**
- Loan 1: $120,000 @ 7.5% (78% LTV) - 24 ETH equivalent collateral
- Loan 2: $95,000 @ 7.2% (76% LTV) - 19 ETH equivalent collateral
- Loan 3: $85,000 @ 6.8% (74% LTV) - 17 ETH equivalent collateral
- Loan 4: $110,000 @ 8.0% (80% LTV) - 22 ETH equivalent collateral
- Loan 5: $70,000 @ 6.5% (72% LTV) - 14 ETH equivalent collateral

**Metrics:**
- Average Loan Size: $96,000
- Weighted Average Rate: ~7.3%
- Average LTV: ~76.0%
- Total Collateral Value: ~$48,000,000

## 📈 Total Statistics

- **Total Pools**: 5
- **Total Loans**: 25
- **Total Principal**: $2,235,000
- **Active Pools**: 4
- **Draft Pools**: 1
- **Marketplace Visible**: 4 pools

## 🏗️ Securitizations

### Securitization 1: BTC Pool #1 Securitization
- **Pool**: BTC Lending Pool #1
- **Status**: OPEN
- **Senior Capital**: $120,000
- **Mezzanine Capital**: $30,000
- **Junior Capital**: $10,000
- **Marketplace**: ✅ Visible

### Securitization 2: Mixed Crypto Pool Securitization
- **Pool**: Mixed Crypto Lending Pool
- **Status**: OPEN
- **Senior Capital**: $180,000
- **Mezzanine Capital**: $40,000
- **Junior Capital**: $20,000
- **Marketplace**: ✅ Visible

## 💳 Subscriptions

- **Total Subscriptions**: 6
- **Confirmed**: 4
- **Pending**: 1
- **Active**: Multiple tranches funded

## 📋 Loan Book Information

Each loan includes:
- **Principal Amount**: Loan value in USD
- **Interest Rate**: Annual percentage rate (in basis points)
- **LTV (Loan-to-Value)**: Collateral ratio percentage
- **Collateral**: Amount of crypto collateral (BTC/ETH)
- **Status**: Current loan status (all "current" for demo)

## 🎯 Use Cases for Demo

1. **Pool Management**: View and manage multiple pools with different statuses
2. **Loan Book Analysis**: Review detailed loan information across pools
3. **Securitization**: Create securitizations from active pools
4. **Investment**: Subscribe to tranches in open securitizations
5. **Marketplace**: Browse marketplace-visible pools and securitizations

## 🔄 To Refresh Demo Data

Run the seed script:
```bash
cd packages/backend
export $(cat .env | grep DATABASE_URL | xargs)
pnpm db:seed
```

Or use the automated script:
```bash
./start-docker-and-test.sh
```

## 📝 Notes

- All loans are currently in "current" status for demo purposes
- Collateral values are approximate USD equivalents
- Interest rates vary to show realistic distribution
- LTV ratios range from 60% to 80% showing different risk profiles
- Pool metrics are automatically calculated from loan data
