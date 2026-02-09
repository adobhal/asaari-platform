'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';
import Link from 'next/link';
import { PoolOverview } from '@/components/PoolOverview';

type TabType = 'overview' | 'loanbook' | 'securitizations' | 'settings';

function PoolDetailContent() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const poolId = params.id as string;
  const [pool, setPool] = useState<any>(null);
  const [securitizations, setSecuritizations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [showLoanForm, setShowLoanForm] = useState(false);
  const [loanForm, setLoanForm] = useState({
    principal: '',
    rateBps: '',
    ltvBps: '',
  });

  // Check if user can manage this pool
  const canManagePool = user?.role === 'PLATFORM_ADMIN' || 
    (user?.role === 'POOL_MANAGER' || user?.role === 'ORIGINATOR') && pool?.originatorId === user?.id;

  useEffect(() => {
    loadPool();
  }, [poolId]);

  const loadPool = async () => {
    try {
      setLoading(true);
      const result = await api.getPool(poolId);
      setPool(result.pool);
      
      // Load securitizations for this pool
      try {
        const secResult = await api.getSecuritizations({ poolId });
        setSecuritizations(secResult.securitizations || []);
      } catch (err) {
        // Ignore if securitizations endpoint fails
        setSecuritizations([]);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load pool');
    } finally {
      setLoading(false);
    }
  };

  const handleAddLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.uploadLoans(poolId, [
        {
          principal: Number(loanForm.principal),
          rateBps: Number(loanForm.rateBps),
          ltvBps: loanForm.ltvBps ? Number(loanForm.ltvBps) : undefined,
        },
      ]);
      setShowLoanForm(false);
      setLoanForm({ principal: '', rateBps: '', ltvBps: '' });
      loadPool();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to add loan');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-bg p-8">
        <div className="max-w-container mx-auto text-text">Loading...</div>
      </div>
    );
  }

  if (!pool) {
    return (
      <div className="min-h-screen bg-bg p-8">
        <div className="max-w-container mx-auto">
          <div className="bg-danger-dim border border-danger text-danger px-4 py-3 rounded">
            {error || 'Pool not found'}
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview' as TabType, label: 'Overview' },
    { id: 'loanbook' as TabType, label: 'Loan Book' },
    { id: 'securitizations' as TabType, label: 'Securitizations' },
    { id: 'settings' as TabType, label: 'Settings' },
  ];

  return (
    <div className="min-h-screen bg-bg text-text">
      <div className="max-w-container mx-auto px-5 py-6">
        <div className="mb-5">
          <Link href="/pools" className="text-accent hover:text-accent-hover transition-colors">
            ← Back to Pools
          </Link>
        </div>

        {/* Hero Section */}
        <header className="hero">
          <h1 className="text-hero font-bold mb-2">{pool.name}</h1>
          <div className="product">{pool.collateralType || 'Loan Pool'}</div>
          <div className="tagline">{pool.description || 'Structured finance pool for asset-backed securities'}</div>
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
          <PoolOverview
            pool={{
              totalPrincipal: Number(pool.totalPrincipal),
              numLoans: pool.numLoans || (pool.loans?.length || 0),
              weightedAvgRate: pool.weightedAvgRate || 0,
              avgLoanSize: pool.avgLoanSize ? Number(pool.avgLoanSize) : undefined,
              avgLtv: pool.avgLtv ? Number(pool.avgLtv) : undefined,
              totalCollateralValue: pool.totalCollateralValue ? Number(pool.totalCollateralValue) : undefined,
              collateralType: pool.collateralType,
            }}
            securitizations={securitizations.map((sec) => ({
              id: sec.id,
              name: sec.name,
              seniorCapital: Number(sec.seniorCapital),
              mezzanineCapital: Number(sec.mezzanineCapital),
              juniorCapital: Number(sec.juniorCapital),
              seniorCouponBps: Number(sec.seniorCouponBps),
              mezzanineCouponBps: Number(sec.mezzanineCouponBps),
              reserveTopupPct: Number(sec.reserveTopupPct),
              reserveCapPct: Number(sec.reserveCapPct),
              status: sec.status,
            }))}
          />
        )}

        {activeTab === 'loanbook' && (
          <div className="space-y-5">
            <div className="card">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold">Loan Book</h3>
                {pool.status === 'DRAFT' && canManagePool && (
                  <button
                    onClick={() => setShowLoanForm(!showLoanForm)}
                    className="btn-primary text-sm"
                  >
                    {showLoanForm ? 'Cancel' : 'Add Loan'}
                  </button>
                )}
              </div>

              {showLoanForm && (
                <form onSubmit={handleAddLoan} className="mb-6 p-4 bg-surface-elevated rounded space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="form-label">Principal ($)</label>
                      <input
                        type="number"
                        required
                        value={loanForm.principal}
                        onChange={(e) => setLoanForm({ ...loanForm, principal: e.target.value })}
                        className="form-input"
                        placeholder="10000"
                      />
                    </div>
                    <div>
                      <label className="form-label">Rate (bps)</label>
                      <input
                        type="number"
                        required
                        value={loanForm.rateBps}
                        onChange={(e) => setLoanForm({ ...loanForm, rateBps: e.target.value })}
                        className="form-input"
                        placeholder="500 = 5%"
                      />
                    </div>
                    <div>
                      <label className="form-label">LTV (bps)</label>
                      <input
                        type="number"
                        value={loanForm.ltvBps}
                        onChange={(e) => setLoanForm({ ...loanForm, ltvBps: e.target.value })}
                        className="form-input"
                        placeholder="7000 = 70%"
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn-primary">
                    Add Loan
                  </button>
                </form>
              )}

              {pool.loans && pool.loans.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="table">
                    <thead>
                      <tr>
                        <th className="text-left">Principal</th>
                        <th className="text-right numeric">Rate</th>
                        <th className="text-right numeric">LTV</th>
                        <th className="text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pool.loans.map((loan: any) => (
                        <tr key={loan.id}>
                          <td>${Number(loan.principal).toLocaleString()}</td>
                          <td className="text-right numeric">{(Number(loan.rateBps) / 100).toFixed(2)}%</td>
                          <td className="text-right numeric">
                            {loan.ltvBps ? `${(Number(loan.ltvBps) / 100).toFixed(2)}%` : 'N/A'}
                          </td>
                          <td className="text-right">{loan.status}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-border font-semibold">
                        <td>Total</td>
                        <td className="text-right numeric">
                          ${pool.loans.reduce((sum: number, loan: any) => sum + Number(loan.principal), 0).toLocaleString()}
                        </td>
                        <td className="text-right">—</td>
                        <td className="text-right">—</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <p className="text-muted text-center py-8">No loans yet. Add your first loan above.</p>
              )}
            </div>

            {pool.numLoans > 0 && pool.status === 'DRAFT' && canManagePool && (
              <div className="card">
                <h3 className="text-lg font-bold mb-4">Actions</h3>
                <div className="flex gap-4">
                  <button
                    onClick={async () => {
                      if (confirm('Generate deterministic loan book? This will add loans to the pool.')) {
                        try {
                          const result = await api.generateLoans(poolId, {
                            numLoans: 267,
                            totalPrincipal: 40_000_000,
                          });
                          alert(`Generated ${result.numLoans} loans (Total: $${result.totalPrincipal.toLocaleString()})`);
                          loadPool();
                        } catch (err: any) {
                          alert(err.response?.data?.error || 'Failed to generate loans');
                        }
                      }
                    }}
                    className="btn-secondary"
                  >
                    Generate Loan Book
                  </button>
                  <Link href={`/securitizations/new?poolId=${poolId}`} className="btn-primary">
                    Create Securitization
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'securitizations' && (
          <div className="space-y-5">
            <div className="card">
              <h3 className="text-lg font-bold mb-4">Securitizations</h3>
              {securitizations.length > 0 ? (
                <div className="space-y-3">
                  {securitizations.map((sec) => (
                    <Link
                      key={sec.id}
                      href={`/securitizations/${sec.id}`}
                      className="block p-4 bg-surface-elevated border border-border rounded hover:border-accent transition-colors"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-semibold mb-1">{sec.name}</h4>
                          <p className="text-small text-muted">{sec.description || 'No description'}</p>
                          <div className="mt-2 grid grid-cols-3 gap-4 text-small">
                            <div>
                              <span className="text-muted">Senior: </span>
                              <span className="font-medium">${(Number(sec.seniorCapital) / 1000000).toFixed(2)}M</span>
                            </div>
                            <div>
                              <span className="text-muted">Mezzanine: </span>
                              <span className="font-medium">${(Number(sec.mezzanineCapital) / 1000000).toFixed(2)}M</span>
                            </div>
                            <div>
                              <span className="text-muted">Junior: </span>
                              <span className="font-medium">${(Number(sec.juniorCapital) / 1000000).toFixed(2)}M</span>
                            </div>
                          </div>
                        </div>
                        <span className={`px-3 py-1 rounded text-sm font-medium ${
                          sec.status === 'OPEN' ? 'bg-success-dim text-success' :
                          sec.status === 'FUNDED' || sec.status === 'ACTIVE' ? 'bg-info-dim text-info' :
                          'bg-muted text-text-soft'
                        }`}>
                          {sec.status}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted mb-4">No securitizations created yet.</p>
                  {canManagePool && (
                    <Link href={`/securitizations/new?poolId=${poolId}`} className="btn-primary">
                      Create Securitization
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-5">
            {pool.status === 'DRAFT' && canManagePool && (
              <div className="card">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-bold">Whitelist</h3>
                  <button
                    onClick={() => {
                      const address = prompt('Enter wallet address to whitelist:');
                      if (address) {
                        api.addToWhitelist(poolId, address)
                          .then(() => {
                            alert('Address added to whitelist');
                            loadPool();
                          })
                          .catch((err: any) => alert(err.response?.data?.error || 'Failed to add to whitelist'));
                      }
                    }}
                    className="btn-primary text-sm"
                  >
                    Add Address
                  </button>
                </div>
                <p className="text-small text-muted mb-4">
                  Only whitelisted addresses can subscribe to securitizations from this pool.
                </p>
              </div>
            )}
            {!canManagePool && (
              <div className="card">
                <p className="text-muted">You don't have permission to manage this pool's settings.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function PoolDetailPage() {
  return (
    <ProtectedRoute>
      <PoolDetailContent />
    </ProtectedRoute>
  );
}
