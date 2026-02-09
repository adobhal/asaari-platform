'use client';

import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';
import Link from 'next/link';

function MarketplaceContent() {
  const { user } = useAuthStore();
  const [securitizations, setSecuritizations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTranche, setSelectedTranche] = useState<{secId: string; trancheId: string; secName: string} | null>(null);
  const [buyAmount, setBuyAmount] = useState('');
  const [sellAmount, setSellAmount] = useState('');
  const [buyLoading, setBuyLoading] = useState(false);
  const [sellLoading, setSellLoading] = useState(false);
  const [userPositions, setUserPositions] = useState<Record<string, number>>({});

  const isAdmin = user?.role === 'PLATFORM_ADMIN';
  const canTrade = user?.role === 'INVESTOR' || user?.role === 'FUND_MANAGER';

  useEffect(() => {
    loadMarketplace();
  }, []);

  const loadMarketplace = async () => {
    try {
      setLoading(true);
      // Admin sees all securitizations, others see only marketplace-visible
      const result = isAdmin 
        ? await api.getSecuritizations() // Admin sees all
        : await api.getSecuritizations({ marketplace: true }); // Others see marketplace-visible only
      setSecuritizations(result.securitizations || []);
      
      // Load user positions if not admin
      if (!isAdmin && canTrade) {
        try {
          const subsResult = await api.getSubscriptions();
          const positions: Record<string, number> = {};
          subsResult.subscriptions?.forEach((sub: any) => {
            if (sub.status === 'CONFIRMED' || sub.status === 'ACTIVE') {
              positions[sub.trancheId] = (positions[sub.trancheId] || 0) + Number(sub.amount);
            }
          });
          setUserPositions(positions);
        } catch (err) {
          // Ignore subscription errors
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load marketplace');
    } finally {
      setLoading(false);
    }
  };

  const handleBuy = async (secId: string, trancheId: string, trancheData: any) => {
    if (!buyAmount || Number(buyAmount) <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    const amountNum = Number(buyAmount);
    const capital = Number(trancheData.capital);
    const funded = Number(trancheData.funded);
    const remaining = capital - funded;
    
    if (amountNum > remaining) {
      setError(`Amount exceeds remaining capacity: $${remaining.toLocaleString()}`);
      return;
    }

    if (trancheData.minSubscription && amountNum < Number(trancheData.minSubscription)) {
      setError(`Minimum subscription: $${Number(trancheData.minSubscription).toLocaleString()}`);
      return;
    }

    if (trancheData.maxSubscription && amountNum > Number(trancheData.maxSubscription)) {
      setError(`Maximum subscription: $${Number(trancheData.maxSubscription).toLocaleString()}`);
      return;
    }

    setBuyLoading(true);
    setError('');

    try {
      await api.createSubscription({
        securitizationId: secId,
        trancheId,
        address: '0xDemo...Wallet', // In real app, get from wallet connection
        amount: amountNum,
        paymentMethod: 'WIRE',
      });

      setBuyAmount('');
      setSelectedTranche(null);
      await loadMarketplace();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Buy failed');
    } finally {
      setBuyLoading(false);
    }
  };

  const handleSell = async (trancheId: string) => {
    if (!sellAmount || Number(sellAmount) <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    const position = userPositions[trancheId] || 0;
    if (Number(sellAmount) > position) {
      setError(`Insufficient position. You have $${position.toLocaleString()}`);
      return;
    }

    setSellLoading(true);
    setError('');

    try {
      // In a real app, this would be a sell/transfer API call
      // For now, we'll just show an error that selling is not yet implemented
      setError('Sell functionality will be available in Phase 5');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Sell failed');
    } finally {
      setSellLoading(false);
    }
  };

  // Flatten all tranches from all securitizations into a single array
  const allTranches = securitizations
    .filter((sec) => sec.status === 'OPEN' || sec.status === 'FUNDED' || sec.status === 'ACTIVE' || isAdmin)
    .flatMap((sec) =>
      (sec.tranches || []).map((tranche: any) => ({
        ...tranche,
        securitizationId: sec.id,
        securitizationName: sec.name,
        poolName: sec.pool?.name,
        status: sec.status,
        maturityDate: sec.maturityDate,
        openDate: sec.openDate,
        closeDate: sec.closeDate,
      }))
    )
    .filter((tranche: any) => {
      // For non-admin, only show tranches from marketplace-visible securitizations
      if (!isAdmin) {
        return true; // Already filtered by marketplace: true in API call
      }
      return true; // Admin sees all
    });

  if (loading) {
    return (
      <div className="min-h-screen bg-bg p-8">
        <div className="max-w-container mx-auto text-text">Loading marketplace...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-text">
      <div className="max-w-container mx-auto px-5 py-6">
        <div className="mb-6">
          <h1 className="text-hero font-bold mb-2">Marketplace</h1>
          <p className="blurb">
            {isAdmin 
              ? 'View all tranches (admin view - read only)' 
              : 'Browse and trade available tranches'}
          </p>
        </div>

        {error && (
          <div className="mb-4 bg-danger-dim border border-danger text-danger px-4 py-3 rounded">
            {error}
          </div>
        )}

        {allTranches.length === 0 ? (
          <div className="card text-center py-12">
            <p className="text-muted mb-4">No tranches available in the marketplace</p>
            <p className="text-small text-text-soft">
              Tranches will appear here once securitizations are connected to the marketplace.
            </p>
          </div>
        ) : (
          <>
            {/* Primary Offerings Section */}
            <div className="mb-8">
              <div className="flex items-center mb-4">
                <div className="w-1 h-8 bg-success mr-3"></div>
                <h2 className="text-card-heading font-bold">Primary Offerings</h2>
              </div>
              
              <div className="card overflow-x-auto">
                <table className="table w-full">
                  <thead>
                    <tr>
                      <th className="text-left">TRANCHE SERIES</th>
                      <th className="text-left">COUPON</th>
                      <th className="text-left">MATURITY</th>
                      <th className="text-right numeric">PRICE</th>
                      <th className="text-right numeric">AVAILABLE</th>
                      <th className="text-right numeric">TOTAL</th>
                      <th className="text-center">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allTranches.map((tranche: any) => {
                      const capital = Number(tranche.capital);
                      const funded = Number(tranche.funded);
                      const remaining = capital - funded;
                      const couponRate = (tranche.couponBps / 100).toFixed(2);
                      const userPosition = userPositions[tranche.id] || 0;
                      const isSelected = selectedTranche?.trancheId === tranche.id;
                      const maturityDate = tranche.maturityDate;
                      
                      const trancheColors = {
                        SENIOR: { text: 'text-senior', bg: 'bg-senior-dim' },
                        MEZZANINE: { text: 'text-mezzanine', bg: 'bg-mezzanine-dim' },
                        JUNIOR: { text: 'text-junior', bg: 'bg-junior-dim' },
                      };
                      const colors = trancheColors[tranche.type as keyof typeof trancheColors] || trancheColors.SENIOR;

                      return (
                        <tr key={tranche.id} className={isSelected ? 'bg-surface-elevated' : ''}>
                          <td>
                            <div>
                              <div className={`font-semibold ${colors.text}`}>
                                {tranche.tokenSymbol || `${tranche.type}-${tranche.id.slice(-6)}`}
                              </div>
                              <div className="text-small text-muted">{tranche.securitizationName}</div>
                            </div>
                          </td>
                          <td>
                            <div className="font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
                              {couponRate}% Fixed
                            </div>
                          </td>
                          <td>
                            <div className="text-small">
                              {tranche.maturityDate 
                                ? new Date(tranche.maturityDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
                                : 'N/A'}
                            </div>
                          </td>
                          <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                            $1.00
                          </td>
                          <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                            {remaining > 0 ? remaining.toLocaleString() : '0'}
                          </td>
                          <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                            {capital.toLocaleString()}
                          </td>
                          <td className="text-center">
                            {!isAdmin && canTrade ? (
                              <div className="flex flex-col gap-2 items-center">
                                {remaining > 0 && tranche.status === 'OPEN' && !tranche.isFullyFunded && (
                                  <>
                                    {isSelected && selectedTranche?.trancheId === tranche.id ? (
                                      <div className="flex flex-col gap-2 w-full max-w-xs">
                                        <input
                                          type="number"
                                          value={buyAmount}
                                          onChange={(e) => setBuyAmount(e.target.value)}
                                          placeholder="Amount"
                                          className="form-input text-small text-center"
                                          style={{ fontVariantNumeric: 'tabular-nums' }}
                                          min={tranche.minSubscription ? Number(tranche.minSubscription) : 0}
                                          max={Math.min(remaining, tranche.maxSubscription ? Number(tranche.maxSubscription) : remaining)}
                                        />
                                        <div className="flex gap-2">
                                          <button
                                            onClick={() => handleBuy(tranche.securitizationId, tranche.id, tranche)}
                                            disabled={buyLoading || !buyAmount || Number(buyAmount) <= 0}
                                            className="btn-primary flex-1 text-small px-4 py-1.5"
                                          >
                                            {buyLoading ? 'Buying...' : 'Buy'}
                                          </button>
                                          <button
                                            onClick={() => {
                                              setSelectedTranche(null);
                                              setBuyAmount('');
                                            }}
                                            className="btn-secondary text-small px-3 py-1.5"
                                          >
                                            ✕
                                          </button>
                                        </div>
                                      </div>
                                    ) : (
                                      <button
                                        onClick={() => setSelectedTranche({ secId: tranche.securitizationId, trancheId: tranche.id, secName: tranche.securitizationName })}
                                        className="btn-primary text-small px-6 py-1.5"
                                        disabled={tranche.isFullyFunded}
                                      >
                                        Buy
                                      </button>
                                    )}
                                  </>
                                )}
                                {userPosition > 0 && (
                                  <>
                                    {isSelected && selectedTranche?.trancheId === tranche.id ? (
                                      <div className="flex flex-col gap-2 w-full max-w-xs">
                                        <input
                                          type="number"
                                          value={sellAmount}
                                          onChange={(e) => setSellAmount(e.target.value)}
                                          placeholder="Amount"
                                          className="form-input text-small text-center"
                                          style={{ fontVariantNumeric: 'tabular-nums' }}
                                          max={userPosition}
                                        />
                                        <div className="flex gap-2">
                                          <button
                                            onClick={() => handleSell(tranche.id)}
                                            disabled={sellLoading || !sellAmount || Number(sellAmount) <= 0}
                                            className="btn-secondary flex-1 text-small px-4 py-1.5"
                                          >
                                            {sellLoading ? 'Selling...' : 'Sell'}
                                          </button>
                                          <button
                                            onClick={() => {
                                              setSelectedTranche(null);
                                              setSellAmount('');
                                            }}
                                            className="btn-secondary text-small px-3 py-1.5"
                                          >
                                            ✕
                                          </button>
                                        </div>
                                      </div>
                                    ) : (
                                      <button
                                        onClick={() => setSelectedTranche({ secId: tranche.securitizationId, trancheId: tranche.id, secName: tranche.securitizationName })}
                                        className="btn-secondary text-small px-6 py-1.5"
                                      >
                                        Sell
                                      </button>
                                    )}
                                  </>
                                )}
                                {remaining === 0 && userPosition === 0 && (
                                  <span className="text-small text-muted">Fully Funded</span>
                                )}
                              </div>
                            ) : (
                              <span className="text-small text-muted">View Only</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Benchmarks Section */}
            <div className="mt-8">
              <div className="flex items-center mb-4">
                <div className="w-1 h-8 bg-success mr-3"></div>
                <h2 className="text-card-heading font-bold">Benchmarks</h2>
              </div>
              
              <div className="card overflow-x-auto">
                <table className="table w-full">
                  <thead>
                    <tr>
                      <th className="text-left">INSTRUMENT</th>
                      <th className="text-right numeric">YIELD</th>
                      <th className="text-left">RISK RATING</th>
                      <th className="text-left">MATURITY</th>
                      <th className="text-right numeric">COMPARISON</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Benchmark Instruments */}
                    <tr>
                      <td>US Treasury Bills</td>
                      <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>5.25%</td>
                      <td>
                        <span className="pill bg-success-dim text-success text-tiny">Risk-Free</span>
                      </td>
                      <td className="text-small">3-12 months</td>
                      <td className="text-right numeric text-muted" style={{ fontVariantNumeric: 'tabular-nums' }}>Base Rate</td>
                    </tr>
                    <tr>
                      <td>Investment Grade Corporate Bonds</td>
                      <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>6.50%</td>
                      <td>
                        <span className="pill bg-info-dim text-info text-tiny">BBB+</span>
                      </td>
                      <td className="text-small">3-10 years</td>
                      <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>+1.25%</td>
                    </tr>
                    <tr>
                      <td>High Yield Bonds</td>
                      <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>8.75%</td>
                      <td>
                        <span className="pill bg-warning-dim text-warning text-tiny">BB</span>
                      </td>
                      <td className="text-small">5-15 years</td>
                      <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>+3.50%</td>
                    </tr>
                    
                    {/* BYT Series from marketplace */}
                    {allTranches
                      .filter((t: any) => t.status === 'OPEN' || t.status === 'FUNDED' || t.status === 'ACTIVE')
                      .slice(0, 3) // Show first 3 as examples
                      .map((tranche: any) => {
                        const couponRate = (tranche.couponBps / 100).toFixed(2);
                        const baseRate = 5.25; // US Treasury rate
                        const comparison = (Number(couponRate) - baseRate).toFixed(2);
                        const trancheColors = {
                          SENIOR: { text: 'text-senior', bg: 'bg-senior-dim' },
                          MEZZANINE: { text: 'text-mezzanine', bg: 'bg-mezzanine-dim' },
                          JUNIOR: { text: 'text-junior', bg: 'bg-junior-dim' },
                        };
                        const colors = trancheColors[tranche.type as keyof typeof trancheColors] || trancheColors.SENIOR;
                        
                        return (
                          <tr key={`benchmark-${tranche.id}`}>
                            <td className={`font-semibold ${colors.text}`}>
                              {tranche.tokenSymbol || `${tranche.type}-${tranche.id.slice(-6)}`}
                            </td>
                            <td className={`text-right numeric font-semibold ${colors.text}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
                              {couponRate}%
                            </td>
                            <td>
                              <span className="pill bg-success-dim text-success text-tiny">Bitcoin-Backed</span>
                            </td>
                            <td className="text-small">
                              {tranche.maturityDate 
                                ? new Date(tranche.maturityDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
                                : 'N/A'}
                            </td>
                            <td className={`text-right numeric font-semibold ${colors.text}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
                              {Number(comparison) > 0 ? '+' : ''}{comparison}%
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function MarketplacePage() {
  return (
    <ProtectedRoute>
      <MarketplaceContent />
    </ProtectedRoute>
  );
}
