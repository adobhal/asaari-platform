'use client';

import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';
import Link from 'next/link';

interface Holding {
  id: string;
  series: string;
  securitizationId: string;
  securitizationName: string;
  trancheId: string;
  trancheType: string;
  source: 'Primary' | 'Secondary';
  coupon: number;
  couponBps: number;
  maturityDate: string | null;
  price: number;
  holdings: number;
  value: number;
  interest: number;
  tokenSymbol: string;
}

function PortfolioContent() {
  const { user } = useAuthStore();
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Wallet state (demo - in production, connect to Web3 wallet)
  const [walletConnected, setWalletConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [walletNetwork, setWalletNetwork] = useState<string>('Ethereum Mainnet');
  const [ethBalance, setEthBalance] = useState<string>('0');
  const [usdcBalance, setUsdcBalance] = useState<string>('0');
  const [tokenBalance, setTokenBalance] = useState<string>('0');
  const [refreshing, setRefreshing] = useState(false);

  // Portfolio summary calculations
  const totalValue = holdings.reduce((sum, h) => sum + h.value, 0);
  const totalInterest = holdings.reduce((sum, h) => sum + h.interest, 0);
  const totalTokens = holdings.reduce((sum, h) => sum + h.holdings, 0);

  useEffect(() => {
    loadPortfolio();
    // Demo: Auto-connect demo wallet
    connectDemoWallet();
  }, []);

  const connectDemoWallet = () => {
    // Demo wallet connection - in production, use Web3 wallet library
    setWalletAddress('0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6');
    setWalletNetwork('Ethereum Mainnet');
    setEthBalance('2.4500');
    setUsdcBalance('1500.00');
    setTokenBalance('150000');
    setWalletConnected(true);
  };

  const disconnectWallet = () => {
    setWalletAddress('');
    setEthBalance('0');
    setUsdcBalance('0');
    setTokenBalance('0');
    setWalletConnected(false);
  };

  const refreshWallet = async () => {
    setRefreshing(true);
    // In production, fetch real balances from blockchain
    await new Promise(resolve => setTimeout(resolve, 1000));
    setRefreshing(false);
  };

  const loadPortfolio = async () => {
    try {
      setLoading(true);
      
      // Load user subscriptions
      const subsResult = await api.getSubscriptions();
      const subscriptions = subsResult.subscriptions || [];
      
      // Filter active subscriptions
      const activeSubs = subscriptions.filter(
        (sub: any) => sub.status === 'CONFIRMED' || sub.status === 'ACTIVE'
      );

      // Group subscriptions by tranche and aggregate
      const holdingsMap = new Map<string, Holding>();

      for (const sub of activeSubs) {
        try {
          // Get securitization details
          const secResult = await api.getSecuritization(sub.securitizationId);
          const sec = secResult.securitization;
          
          // Find the tranche
          const tranche = sec.tranches?.find((t: any) => t.id === sub.trancheId);
          if (!tranche) continue;

          const trancheType = tranche.type;
          const amount = Number(sub.amount);
          const couponBps = Number(tranche.couponBps);
          const coupon = couponBps / 100;
          
          // Generate series ID (e.g., ASA-8F2612)
          const seriesId = `ASA-${sub.trancheId.substring(0, 6).toUpperCase()}`;
          
          // Determine source (Primary if first subscription, Secondary otherwise)
          const source = sub.createdAt === sub.createdAt ? 'Primary' : 'Secondary';
          
          // Calculate current price (simplified - in production, fetch from market)
          const price = 1.0; // Default to $1.00
          
          // Calculate value
          const value = amount * price;
          
          // Calculate accrued interest from epochs
          let interest = 0;
          try {
            const epochsResult = await api.getEpochs(sub.securitizationId);
            const epochs = epochsResult.epochs || [];
            
            // Calculate pro-rata interest from epochs
            for (const epoch of epochs) {
              const upperTrancheType = trancheType.toUpperCase();
              let claimablePerEpoch = 0;
              
              if (upperTrancheType === 'SENIOR') {
                claimablePerEpoch = Number(epoch.seniorClaimable || 0);
              } else if (upperTrancheType === 'MEZZANINE') {
                claimablePerEpoch = Number(epoch.mezzanineClaimable || 0);
              } else if (upperTrancheType === 'JUNIOR') {
                claimablePerEpoch = Number(epoch.juniorClaimable || 0);
              }
              
              const totalSupply = upperTrancheType === 'SENIOR' 
                ? Number(epoch.seniorTotalSupply || 0)
                : upperTrancheType === 'MEZZANINE'
                ? Number(epoch.mezzanineTotalSupply || 0)
                : Number(epoch.juniorTotalSupply || 0);
              
              if (totalSupply > 0) {
                const proRataShare = amount / totalSupply;
                interest += claimablePerEpoch * proRataShare;
              }
            }
          } catch (err) {
            // Fallback to simple calculation if epochs not available
            const createdAt = new Date(sub.createdAt);
            const now = new Date();
            const monthsHeld = Math.max(0, (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24 * 30));
            interest = amount * (coupon / 100) * monthsHeld;
          }

          const key = `${sub.securitizationId}-${sub.trancheId}`;
          
          if (holdingsMap.has(key)) {
            const existing = holdingsMap.get(key)!;
            existing.holdings += amount;
            existing.value += value;
            existing.interest += interest;
          } else {
            holdingsMap.set(key, {
              id: sub.id,
              series: seriesId,
              securitizationId: sub.securitizationId,
              securitizationName: sec.name,
              trancheId: sub.trancheId,
              trancheType: trancheType,
              source: source,
              coupon: coupon,
              couponBps: couponBps,
              maturityDate: sec.maturityDate,
              price: price,
              holdings: amount,
              value: value,
              interest: interest,
              tokenSymbol: tranche.tokenSymbol || `${trancheType.substring(0, 3)}`,
            });
          }
        } catch (err) {
          console.error('Error loading subscription details:', err);
        }
      }

      setHoldings(Array.from(holdingsMap.values()));
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load portfolio');
    } finally {
      setLoading(false);
    }
  };

  const handleBuy = async (holding: Holding) => {
    const amount = prompt(`Enter amount to buy (USDC) for ${holding.series}:`);
    if (!amount || Number(amount) <= 0) return;

    try {
      await api.createSubscription({
        securitizationId: holding.securitizationId,
        trancheId: holding.trancheId,
        address: walletAddress || '0xDemo...Wallet',
        amount: Number(amount),
        paymentMethod: 'WIRE',
      });
      
      await loadPortfolio();
      alert(`Successfully purchased $${Number(amount).toLocaleString()} of ${holding.series}`);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Purchase failed');
    }
  };

  const handleSell = async (holding: Holding) => {
    const amount = prompt(`Enter amount to sell (USDC) for ${holding.series}:\n\nCurrent holdings: $${holding.holdings.toLocaleString()}`);
    if (!amount || Number(amount) <= 0) return;

    if (Number(amount) > holding.holdings) {
      alert(`Insufficient holdings. You have $${holding.holdings.toLocaleString()}`);
      return;
    }

    // In production, this would call a sell/transfer API
    alert('Sell functionality will be available in Phase 5');
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  };

  const formatAddress = (address: string) => {
    if (address.length <= 10) return address;
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg p-8">
        <div className="max-w-container mx-auto text-text">Loading portfolio...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <div className="max-w-container mx-auto px-5 py-6">
        {/* Page Title */}
        <h1 className="text-4xl font-bold mb-8 text-text">Portfolio</h1>

        {error && (
          <div className="mb-6 bg-danger-dim border border-danger text-danger px-4 py-3 rounded">
            {error}
          </div>
        )}

        {/* Web3 Wallet Section */}
        <div className="card mb-6">
          <h2 className="text-xl font-bold mb-4">Web3 Wallet</h2>
          {walletConnected ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-muted mb-1">WALLET ADDRESS</div>
                  <div className="font-mono text-lg font-semibold">{formatAddress(walletAddress)}</div>
                </div>
                <div>
                  <div className="text-sm text-muted mb-1">NETWORK</div>
                  <div className="text-lg font-semibold">{walletNetwork}</div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-border">
                <div>
                  <div className="text-sm text-muted mb-1">ETH BALANCE</div>
                  <div className="text-xl font-bold text-success">{ethBalance} ETH</div>
                </div>
                <div>
                  <div className="text-sm text-muted mb-1">USDC BALANCE</div>
                  <div className="text-xl font-bold text-success">${usdcBalance}</div>
                </div>
                <div>
                  <div className="text-sm text-muted mb-1">ASA TOKENS</div>
                  <div className="text-xl font-bold text-success">{Number(tokenBalance).toLocaleString()} ASA</div>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={disconnectWallet}
                  className="px-4 py-2 bg-surface-elevated border border-border rounded hover:border-danger transition-colors text-text"
                >
                  Disconnect
                </button>
                <button
                  onClick={refreshWallet}
                  disabled={refreshing}
                  className="px-4 py-2 bg-success text-white rounded hover:bg-success-hover transition-colors disabled:opacity-50"
                >
                  {refreshing ? 'Refreshing...' : 'Refresh'}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <button
                onClick={connectDemoWallet}
                className="px-4 py-2 bg-success text-white rounded hover:bg-success-hover transition-colors"
              >
                Connect Wallet
              </button>
            </div>
          )}
        </div>

        {/* Key Financial Summaries */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="card">
            <div className="text-sm text-muted mb-2">TOTAL PORTFOLIO VALUE</div>
            <div className="text-3xl font-bold text-success">${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          </div>
          <div className="card">
            <div className="text-sm text-muted mb-2">INTEREST EARNED</div>
            <div className="text-3xl font-bold text-success">${totalInterest.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          </div>
          <div className="card">
            <div className="text-sm text-muted mb-2">USDC BALANCE</div>
            <div className="text-3xl font-bold text-text">${Number(usdcBalance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          </div>
          <div className="card">
            <div className="text-sm text-muted mb-2">ASA TOKENS HELD</div>
            <div className="text-3xl font-bold text-success">{totalTokens.toLocaleString()}</div>
          </div>
        </div>

        {/* Current Holdings Table */}
        <div className="card">
          <div className="flex items-center mb-6">
            <div className="w-1 h-8 bg-success mr-3"></div>
            <h2 className="text-xl font-bold">Current Holdings</h2>
          </div>

          {holdings.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted mb-4">No holdings yet</p>
              <Link href="/marketplace" className="text-accent hover:text-accent-hover">
                Browse marketplace to start investing
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 text-sm font-semibold">ASA SERIES</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold">SOURCE</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold">COUPON</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold">MATURITY</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold">PRICE</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold">HOLDINGS</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold">VALUE</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold">INTEREST</th>
                    <th className="text-center py-3 px-4 text-sm font-semibold">ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {holdings.map((holding) => (
                    <tr key={holding.id} className="border-b border-border hover:bg-surface-elevated transition-colors">
                      <td className="py-4 px-4">
                        <div className="font-semibold">{holding.series}</div>
                        <div className="text-sm text-muted">{holding.securitizationName}</div>
                      </td>
                      <td className="py-4 px-4">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          holding.source === 'Primary' 
                            ? 'bg-success-dim text-success' 
                            : 'bg-info-dim text-info'
                        }`}>
                          {holding.source}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <span className="font-medium">{holding.coupon.toFixed(1)}% Fixed</span>
                      </td>
                      <td className="py-4 px-4">
                        {formatDate(holding.maturityDate)}
                      </td>
                      <td className="py-4 px-4 text-right font-medium">
                        ${holding.price.toFixed(2)}
                      </td>
                      <td className="py-4 px-4 text-right font-medium">
                        {holding.holdings.toLocaleString()}
                      </td>
                      <td className="py-4 px-4 text-right font-semibold">
                        ${holding.value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-4 px-4 text-right font-semibold text-success">
                        ${holding.interest.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex gap-2 justify-center">
                          <button
                            onClick={() => handleBuy(holding)}
                            className="px-3 py-1 bg-success text-white text-sm rounded hover:bg-success-hover transition-colors"
                          >
                            Buy
                          </button>
                          <button
                            onClick={() => handleSell(holding)}
                            className="px-3 py-1 bg-surface-elevated border border-border text-text text-sm rounded hover:border-accent transition-colors"
                          >
                            Sell
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PortfolioPage() {
  const { user } = useAuthStore();
  
  // Only show portfolio to investors and fund managers
  if (user && user.role !== 'INVESTOR' && user.role !== 'FUND_MANAGER' && user.role !== 'PLATFORM_ADMIN') {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-bg p-8">
          <div className="max-w-container mx-auto">
            <div className="bg-danger-dim border border-danger text-danger px-4 py-3 rounded">
              You don't have permission to view this page.
            </div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <PortfolioContent />
    </ProtectedRoute>
  );
}
