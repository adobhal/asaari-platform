'use client';

import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';
import Link from 'next/link';

function PoolsContent() {
  const { user } = useAuthStore();
  const [pools, setPools] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const canCreatePool = user?.role === 'POOL_MANAGER' || user?.role === 'ORIGINATOR' || user?.role === 'PLATFORM_ADMIN';

  useEffect(() => {
    loadPools();
  }, []);

  const loadPools = async () => {
    try {
      setLoading(true);
      const result = await api.getPools();
      setPools(result.pools || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load pools');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">Loading pools...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <div className="max-w-7xl mx-auto p-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Loan Pools</h1>
          {canCreatePool && (
            <Link
              href="/pools/new"
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Create Pool
            </Link>
          )}
        </div>

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {pools.length === 0 ? (
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-8 text-center">
            <p className="text-gray-400 mb-4">No pools found</p>
            {canCreatePool && (
              <Link
                href="/pools/new"
                className="text-blue-400 hover:text-blue-300"
              >
                Create your first pool
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pools.map((pool) => (
              <Link
                key={pool.id}
                href={`/pools/${pool.id}`}
                className="bg-gray-800 rounded-lg border border-gray-700 p-6 hover:border-gray-600 transition"
              >
                <h3 className="text-xl font-semibold mb-2">{pool.name}</h3>
                <p className="text-gray-400 text-sm mb-4">{pool.description || 'No description'}</p>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Status:</span>
                    <span className="font-medium">{pool.status}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Total Principal:</span>
                    <span className="font-medium">${Number(pool.totalPrincipal).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Loans:</span>
                    <span className="font-medium">{pool.numLoans}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function PoolsPage() {
  return (
    <ProtectedRoute>
      <PoolsContent />
    </ProtectedRoute>
  );
}
