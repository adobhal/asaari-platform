'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';
import Link from 'next/link';
import { TrancheSubscription } from '@/components/TrancheSubscription';
import { TrancheSubscriptionTable } from '@/components/TrancheSubscriptionTable';
import { SecuritizationOverview } from '@/components/SecuritizationOverview';
import { TrancheReturns } from '@/components/TrancheReturns';
import { TrancheCard } from '@/components/TrancheCard';

type TabType = 'overview' | 'returns' | 'loanbook' | 'simulation' | 'settings' | 'revenue';

function SecuritizationDetailContent() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const secId = params.id as string;
  const [sec, setSec] = useState<any>(null);
  const [pool, setPool] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [userPositions, setUserPositions] = useState<Record<string, number>>({});
  const [epochs, setEpochs] = useState<any[]>([]);
  const [remittances, setRemittances] = useState<any[]>([]);

  // Check if user can manage this securitization
  const canManageSecuritization = user?.role === 'PLATFORM_ADMIN' || 
    (user?.role === 'POOL_MANAGER' || user?.role === 'ORIGINATOR') && pool?.originatorId === user?.id;

  useEffect(() => {
    loadSecuritization();
  }, [secId]);

  const loadSecuritization = async () => {
    try {
      setLoading(true);
      const result = await api.getSecuritization(secId);
      setSec(result.securitization);

      // Load pool data
      if (result.securitization.poolId) {
        const poolResult = await api.getPool(result.securitization.poolId);
        setPool(poolResult.pool);
      }

      // Load user subscriptions to calculate positions
      const subsResult = await api.getSubscriptions({ securitizationId: secId });
      const positions: Record<string, number> = {};
      subsResult.subscriptions?.forEach((sub: any) => {
        if (sub.status === 'CONFIRMED' || sub.status === 'ACTIVE') {
          positions[sub.trancheId] = (positions[sub.trancheId] || 0) + Number(sub.amount);
        }
      });
      setUserPositions(positions);

      // Load epochs and remittances
      try {
        const epochsResult = await api.getEpochs(secId);
        setEpochs(epochsResult.epochs || []);
      } catch (err) {
        // Ignore if not available
      }

      try {
        const remittancesResult = await api.getRemittances(secId);
        setRemittances(remittancesResult.remittances || []);
      } catch (err) {
        // Ignore if not available
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load securitization');
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = () => {
    loadSecuritization();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg p-8">
        <div className="max-w-container mx-auto text-text">Loading...</div>
      </div>
    );
  }

  if (!sec) {
    return (
      <div className="min-h-screen bg-bg p-8">
        <div className="max-w-container mx-auto">
          <div className="bg-danger-dim border border-danger text-danger px-4 py-3 rounded">
            {error || 'Securitization not found'}
          </div>
        </div>
      </div>
    );
  }

  const totalCapital = Number(sec.seniorCapital) + Number(sec.mezzanineCapital) + Number(sec.juniorCapital);
  const seniorPct = (Number(sec.seniorCapital) / totalCapital) * 100;
  const mezzaninePct = (Number(sec.mezzanineCapital) / totalCapital) * 100;
  const juniorPct = (Number(sec.juniorCapital) / totalCapital) * 100;

  // Calculate returns data (simplified - in real app, this would come from backend)
  const calculateReturns = (tranche: any, type: 'SENIOR' | 'MEZZANINE' | 'JUNIOR') => {
    const capital = Number(tranche.capital);
    const couponBps = Number(tranche.couponBps);
    const periods = [];
    
    if (type === 'SENIOR' || type === 'MEZZANINE') {
      // Fixed coupon payments
      const monthlyCoupon = (capital * couponBps) / 10000 / 12;
      const periodYield = (monthlyCoupon / capital) * 100;
      for (let i = 1; i <= 12; i++) {
        periods.push({
          period: i,
          amount: monthlyCoupon,
          yield: periodYield,
        });
      }
      const ytdYield = (monthlyCoupon * 12 / capital) * 100;
      return { periods, ytdYield };
    } else {
      // Junior residual - decreasing payments (simplified simulation)
      const totalInterest = pool ? (Number(pool.totalPrincipal) * (pool.weightedAvgRate || 0)) / 10000 : capital * 0.1;
      const reserveTopup = totalInterest * 0.05;
      const seniorCoupon = (Number(sec.seniorCapital) * Number(sec.seniorCouponBps)) / 10000;
      const mezzanineCoupon = (Number(sec.mezzanineCapital) * Number(sec.mezzanineCouponBps)) / 10000;
      const netAvailable = totalInterest - reserveTopup;
      const juniorTotal = netAvailable - seniorCoupon - mezzanineCoupon;
      
      // Simulate decreasing payments
      const baseMonthly = juniorTotal / 12;
      for (let i = 1; i <= 12; i++) {
        const amount = baseMonthly * (1 - (i - 1) * 0.01); // Slight decrease over time
        periods.push({
          period: i,
          amount: amount,
          yield: (amount / capital) * 100,
        });
      }
      const ytdYield = (periods.reduce((sum, p) => sum + p.amount, 0) / capital) * 100;
      return { periods, ytdYield };
    }
  };

  const seniorTranche = sec.tranches?.find((t: any) => t.type === 'SENIOR');
  const mezzanineTranche = sec.tranches?.find((t: any) => t.type === 'MEZZANINE');
  const juniorTranche = sec.tranches?.find((t: any) => t.type === 'JUNIOR');
  
  const seniorReturns = seniorTranche
    ? calculateReturns(seniorTranche, 'SENIOR')
    : { periods: [], ytdYield: 0 };
  const mezzanineReturns = mezzanineTranche
    ? calculateReturns(mezzanineTranche, 'MEZZANINE')
    : { periods: [], ytdYield: 0 };
  const juniorReturns = juniorTranche
    ? calculateReturns(juniorTranche, 'JUNIOR')
    : { periods: [], ytdYield: 0 };

  const tabs = [
    { id: 'overview' as TabType, label: 'Overview' },
    { id: 'returns' as TabType, label: 'Returns' },
    { id: 'loanbook' as TabType, label: 'Loan book' },
    { id: 'simulation' as TabType, label: 'Simulation steps' },
    { id: 'settings' as TabType, label: 'Settings' },
    { id: 'revenue' as TabType, label: 'Revenue' },
  ];

  return (
    <div className="min-h-screen bg-bg text-text">
      <div className="max-w-container mx-auto px-5 py-6">
        <div className="mb-5">
          <Link href="/securitizations" className="text-accent hover:text-accent-hover transition-colors">
            ← Back to Securitizations
          </Link>
        </div>

        {/* Hero Section */}
        <header className="hero">
          <h1 className="text-hero font-bold mb-2">{sec.name || 'BTC-ABS'}</h1>
          <div className="product">Bitcoin-Collateralized Asset-Backed Securities</div>
          <div className="tagline">{sec.description || 'Structured finance platform for Bitcoin-backed loan pools'}</div>
        </header>

        {/* Tabs */}
        <nav className="tab-list" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            {/* Tranche Subscription */}
            {sec.status === 'OPEN' && (
              <TrancheSubscription
                securitizationId={secId}
                tranches={sec.tranches || []}
                userPositions={userPositions}
                onSubscribe={handleSubscribe}
              />
            )}

            {/* Tranche Subscription Table */}
            <TrancheSubscriptionTable tranches={sec.tranches || []} />

            {/* Tranche Details Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
              {sec.tranches?.map((tranche: any, index: number) => {
                const borderColors = ['border-senior', 'border-mezzanine', 'border-junior'];
                const descriptions = {
                  SENIOR: 'Protected / Lower Risk · Priority monthly income with structural protection from junior subordination.',
                  MEZZANINE: 'Subordinated / Medium Risk · Higher yield than senior with payment priority over junior; losses hit junior first, then mezzanine.',
                  JUNIOR: 'First-Loss / Higher Risk · Leveraged exposure to the loan pool\'s performance, absorbing first losses in exchange for higher potential returns.',
                };
                const totalCapital = Number(sec.seniorCapital) + Number(sec.mezzanineCapital) + Number(sec.juniorCapital);
                const percentage = (Number(tranche.capital) / totalCapital) * 100;

                return (
                  <TrancheCard
                    key={tranche.id}
                    type={tranche.type}
                    capital={Number(tranche.capital)}
                    funded={Number(tranche.funded)}
                    couponBps={Number(tranche.couponBps)}
                    rating={tranche.type === 'SENIOR' ? 'AA' : tranche.type === 'MEZZANINE' ? 'BBB' : 'NR'}
                    description={descriptions[tranche.type as keyof typeof descriptions]}
                    percentage={percentage}
                    borderColor={borderColors[index % 3]}
                  />
                );
              })}
            </div>

            {/* Securitization Overview */}
            {pool && (
              <SecuritizationOverview
                pool={{
                  totalPrincipal: Number(pool.totalPrincipal),
                  numLoans: pool.numLoans,
                  weightedAvgRate: pool.weightedAvgRate || 0,
                  annualInterestIncome: (Number(pool.totalPrincipal) * (pool.weightedAvgRate || 0)) / 10000,
                  monthlyInterestIncome: (Number(pool.totalPrincipal) * (pool.weightedAvgRate || 0)) / 10000 / 12,
                  reserveBalance: 0,
                  reserveTopupPct: Number(sec.reserveTopupPct),
                }}
                capital={{
                  seniorCapital: Number(sec.seniorCapital),
                  mezzanineCapital: Number(sec.mezzanineCapital),
                  juniorCapital: Number(sec.juniorCapital),
                  totalCapital,
                }}
              />
            )}
          </div>
        )}

        {activeTab === 'returns' && (
          <div>
            {sec.tranches && sec.tranches.length > 0 && (
              <TrancheReturns
                tranches={[
                  {
                    type: 'SENIOR',
                    capital: Number(sec.seniorCapital),
                    couponBps: Number(sec.seniorCouponBps),
                    targetYield: 6,
                    ytdYield: seniorReturns.ytdYield,
                    periods: seniorReturns.periods,
                    borderColor: 'border-senior',
                    description: 'Senior Notes offer lower-risk, priority monthly income with structural protection from junior subordination.',
                  },
                  {
                    type: 'MEZZANINE',
                    capital: Number(sec.mezzanineCapital),
                    couponBps: Number(sec.mezzanineCouponBps),
                    targetYield: 8,
                    ytdYield: mezzanineReturns.ytdYield,
                    periods: mezzanineReturns.periods,
                    borderColor: 'border-mezzanine',
                    description: 'Mezzanine Notes offer higher yield than senior with payment priority over junior; losses hit junior first, then mezzanine.',
                  },
                  {
                    type: 'JUNIOR',
                    capital: Number(sec.juniorCapital),
                    couponBps: 0,
                    targetYield: 10,
                    ytdYield: juniorReturns.ytdYield,
                    periods: juniorReturns.periods,
                    borderColor: 'border-junior',
                    description: 'Junior Certificates provide leveraged exposure to the loan pool\'s performance, absorbing first losses in exchange for higher potential returns.',
                  },
                ]}
              />
            )}
          </div>
        )}

        {activeTab === 'loanbook' && pool && (
          <div className="card">
            <h2 className="mb-2">Loan Book</h2>
            {pool.loans && pool.loans.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th className="text-left">PRINCIPAL</th>
                      <th className="text-right numeric">RATE</th>
                      <th className="text-right numeric">LTV</th>
                      <th className="text-right">STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pool.loans.map((loan: any) => (
                      <tr key={loan.id}>
                        <td className="font-variant-numeric">${Number(loan.principal).toLocaleString()}</td>
                        <td className="text-right numeric">{(Number(loan.rateBps) / 100).toFixed(2)}%</td>
                        <td className="text-right numeric">
                          {loan.ltvBps ? `${(Number(loan.ltvBps) / 100).toFixed(2)}%` : 'N/A'}
                        </td>
                        <td className="text-right">{loan.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-muted">No loans in this pool</p>
            )}
          </div>
        )}

        {activeTab === 'simulation' && (
          <div className="space-y-6">
            <div className="card">
              <h2 className="mb-4">Epoch Distributions</h2>
              {epochs.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-700">
                        <th className="text-left py-3 px-4 text-sm font-semibold">Epoch</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold">Period</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold">Remittance</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold">Senior</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold">Mezzanine</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold">Junior</th>
                      </tr>
                    </thead>
                    <tbody>
                      {epochs.map((epoch: any) => (
                        <tr key={epoch.id} className="border-b border-gray-800">
                          <td className="py-3 px-4 font-medium">#{epoch.epochId}</td>
                          <td className="text-right py-3 px-4">{epoch.period}</td>
                          <td className="text-right py-3 px-4">${Number(epoch.remittanceAmount).toLocaleString()}</td>
                          <td className="text-right py-3 px-4">${Number(epoch.seniorClaimable).toLocaleString()}</td>
                          <td className="text-right py-3 px-4">${Number(epoch.mezzanineClaimable).toLocaleString()}</td>
                          <td className="text-right py-3 px-4">${Number(epoch.juniorClaimable).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-muted">No epochs distributed yet.</p>
              )}
            </div>

            <div className="card">
              <h2 className="mb-4">Remittances</h2>
              {remittances.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-700">
                        <th className="text-left py-3 px-4 text-sm font-semibold">Period</th>
                        <th className="text-right py-3 px-4 text-sm font-semibold">Amount</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold">Notes</th>
                        <th className="text-left py-3 px-4 text-sm font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {remittances.map((rem: any) => (
                        <tr key={rem.id} className="border-b border-gray-800">
                          <td className="py-3 px-4">{rem.period || 'N/A'}</td>
                          <td className="text-right py-3 px-4">${Number(rem.amount).toLocaleString()}</td>
                          <td className="py-3 px-4 text-sm text-muted">{rem.notes || '—'}</td>
                          <td className="py-3 px-4 text-sm text-muted">
                            {new Date(rem.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-muted">No remittances recorded yet.</p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div className="card">
              <h2 className="mb-4">Settings</h2>
              <div className="space-y-4">
                <div>
                  <label className="form-label">Reserve Top-Up Rate</label>
                  <div className="text-lg font-semibold">{(Number(sec.reserveTopupPct) * 100).toFixed(1)}%</div>
                </div>
                <div>
                  <label className="form-label">Reserve Cap</label>
                  <div className="text-lg font-semibold">{(Number(sec.reserveCapPct) * 100).toFixed(1)}%</div>
                </div>
                {sec.openDate && (
                  <div>
                    <label className="form-label">Open Date</label>
                    <div className="text-lg font-semibold">{new Date(sec.openDate).toLocaleDateString()}</div>
                  </div>
                )}
                {sec.closeDate && (
                  <div>
                    <label className="form-label">Close Date</label>
                    <div className="text-lg font-semibold">{new Date(sec.closeDate).toLocaleDateString()}</div>
                  </div>
                )}
                {sec.maturityDate && (
                  <div>
                    <label className="form-label">Maturity Date</label>
                    <div className="text-lg font-semibold">{new Date(sec.maturityDate).toLocaleDateString()}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Reserve Balance */}
            {sec.reserve && (
              <div className="card">
                <h2 className="mb-4">Reserve Account</h2>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <div className="text-sm text-muted mb-1">Current Balance</div>
                    <div className="text-xl font-semibold">${Number(sec.reserve.balance).toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted mb-1">Total Top-ups</div>
                    <div className="text-xl font-semibold">${Number(sec.reserve.totalTopups).toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted mb-1">Total Drawdowns</div>
                    <div className="text-xl font-semibold">${Number(sec.reserve.totalDrawdowns).toLocaleString()}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Remittance Recording */}
            {(sec.status === 'ACTIVE' || sec.status === 'FUNDED') && canManageSecuritization && (
              <div className="card">
                <h2 className="mb-4">Record Remittance</h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const formData = new FormData(e.target as HTMLFormElement);
                    const amount = Number(formData.get('amount'));
                    const period = formData.get('period') as string;
                    const notes = formData.get('notes') as string;

                    try {
                      await api.recordRemittance(secId, amount, period || undefined, notes || undefined);
                      alert('Remittance recorded successfully');
                      loadSecuritization();
                      (e.target as HTMLFormElement).reset();
                    } catch (err: any) {
                      alert(err.response?.data?.error || 'Failed to record remittance');
                    }
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="form-label">Amount (USDC)</label>
                    <input
                      type="number"
                      name="amount"
                      required
                      className="form-input"
                      placeholder="333333"
                    />
                  </div>
                  <div>
                    <label className="form-label">Period (YYYY-MM, optional)</label>
                    <input
                      type="text"
                      name="period"
                      className="form-input"
                      placeholder="2024-01"
                    />
                  </div>
                  <div>
                    <label className="form-label">Notes (optional)</label>
                    <textarea
                      name="notes"
                      className="form-input"
                      rows={3}
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary"
                  >
                    Record Remittance
                  </button>
                </form>
              </div>
            )}

            {/* Epoch Distribution */}
            {(sec.status === 'ACTIVE' || sec.status === 'FUNDED') && canManageSecuritization && (
              <div className="card">
                <h2 className="mb-4">Distribute Epoch</h2>
                <p className="text-sm text-muted mb-4">
                  Distribute available remittance according to the payment waterfall.
                </p>
                <button
                  onClick={async () => {
                    if (confirm('Distribute epoch? This will calculate and create claimable distributions.')) {
                      try {
                        const result = await api.distributeEpoch(secId);
                        alert(`Epoch ${result.distribution.epochId} distributed successfully`);
                        loadSecuritization();
                      } catch (err: any) {
                        alert(err.response?.data?.error || 'Failed to distribute epoch');
                      }
                    }
                  }}
                  className="btn btn-primary"
                >
                  Distribute Epoch
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'revenue' && (
          <div className="card">
            <h2 className="mb-2">Revenue</h2>
            <p className="text-muted">
              Platform revenue tracking and analytics will be available in Phase 5.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SecuritizationDetailPage() {
  return (
    <ProtectedRoute>
      <SecuritizationDetailContent />
    </ProtectedRoute>
  );
}
