'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { api } from '@/lib/api';

function NewSecuritizationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const poolId = searchParams.get('poolId') || '';

  const [pool, setPool] = useState<any>(null);
  const [formData, setFormData] = useState({
    poolId: poolId,
    name: '',
    description: '',
    seniorCapital: '',
    mezzanineCapital: '',
    juniorCapital: '',
    seniorCouponBps: '',
    mezzanineCouponBps: '',
    reserveTopupPct: '',
    reserveCapPct: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (poolId) {
      loadPool();
    }
  }, [poolId]);

  const loadPool = async () => {
    try {
      const result = await api.getPool(poolId);
      setPool(result.pool);
      setFormData((prev) => ({ ...prev, poolId }));
    } catch (err: any) {
      setError('Failed to load pool');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await api.createSecuritization({
        poolId: formData.poolId,
        name: formData.name,
        description: formData.description || undefined,
        seniorCapital: Number(formData.seniorCapital),
        mezzanineCapital: Number(formData.mezzanineCapital),
        juniorCapital: Number(formData.juniorCapital),
        seniorCouponBps: Number(formData.seniorCouponBps),
        mezzanineCouponBps: Number(formData.mezzanineCouponBps),
        reserveTopupPct: Number(formData.reserveTopupPct) / 100,
        reserveCapPct: Number(formData.reserveCapPct) / 100,
      });
      router.push(`/securitizations/${result.securitization.id}`);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create securitization');
    } finally {
      setLoading(false);
    }
  };

  const totalCapital = Number(formData.seniorCapital || 0) + 
                       Number(formData.mezzanineCapital || 0) + 
                       Number(formData.juniorCapital || 0);
  const poolPrincipal = pool ? Number(pool.totalPrincipal) : 0;
  const isValid = totalCapital <= poolPrincipal && totalCapital > 0;

  return (
    <div className="min-h-screen bg-gray-900">
      <div className="max-w-3xl mx-auto p-8">
        <h1 className="text-3xl font-bold mb-6">Create Securitization</h1>

        {pool && (
          <div className="bg-blue-50 border border-blue-200 rounded p-4 mb-6">
            <p className="text-sm text-blue-800">
              Pool: <strong>{pool.name}</strong> - Total Principal: ${poolPrincipal.toLocaleString()}
            </p>
          </div>
        )}

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-gray-800 rounded-lg border border-gray-700 p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-md text-white"
              placeholder="Securitization 1"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-md text-white"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Senior Capital ($) *
              </label>
              <input
                type="number"
                required
                value={formData.seniorCapital}
                onChange={(e) => setFormData({ ...formData, seniorCapital: e.target.value })}
                className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-md text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mezzanine Capital ($) *
              </label>
              <input
                type="number"
                required
                value={formData.mezzanineCapital}
                onChange={(e) => setFormData({ ...formData, mezzanineCapital: e.target.value })}
                className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-md text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Junior Capital ($) *
              </label>
              <input
                type="number"
                required
                value={formData.juniorCapital}
                onChange={(e) => setFormData({ ...formData, juniorCapital: e.target.value })}
                className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-md text-white"
              />
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded">
            <div className="flex justify-between text-sm">
              <span>Total Capital:</span>
              <span className="font-semibold">${totalCapital.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm mt-1">
              <span>Pool Principal:</span>
              <span>${poolPrincipal.toLocaleString()}</span>
            </div>
            {!isValid && totalCapital > 0 && (
              <p className="text-red-600 text-xs mt-2">
                Total capital cannot exceed pool principal
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Senior Coupon (bps) *
              </label>
              <input
                type="number"
                required
                value={formData.seniorCouponBps}
                onChange={(e) => setFormData({ ...formData, seniorCouponBps: e.target.value })}
                className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-md text-white"
                placeholder="400 = 4%"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mezzanine Coupon (bps) *
              </label>
              <input
                type="number"
                required
                value={formData.mezzanineCouponBps}
                onChange={(e) => setFormData({ ...formData, mezzanineCouponBps: e.target.value })}
                className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-md text-white"
                placeholder="800 = 8%"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Reserve Top-up (%) *
              </label>
              <input
                type="number"
                required
                step="0.01"
                value={formData.reserveTopupPct}
                onChange={(e) => setFormData({ ...formData, reserveTopupPct: e.target.value })}
                className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-md text-white"
                placeholder="5 = 5%"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Reserve Cap (%) *
              </label>
              <input
                type="number"
                required
                step="0.01"
                value={formData.reserveCapPct}
                onChange={(e) => setFormData({ ...formData, reserveCapPct: e.target.value })}
                className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-md text-white"
                placeholder="10 = 10%"
              />
            </div>
          </div>

          <div className="flex space-x-4">
            <button
              type="submit"
              disabled={loading || !isValid}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Securitization'}
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function NewSecuritizationPage() {
  return (
    <ProtectedRoute>
      <NewSecuritizationContent />
    </ProtectedRoute>
  );
}
