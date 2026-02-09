'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/auth-store';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import Link from 'next/link';

function DashboardContent() {
  const { user } = useAuthStore();

  return (
    <div className="min-h-screen bg-bg">
      <main className="max-w-container mx-auto px-5 py-6">
        <div className="px-4 py-6 sm:px-0">
          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Dashboard</h2>
            <p className="text-gray-400">Welcome, {user?.email}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(user?.role === 'POOL_MANAGER' || user?.role === 'ORIGINATOR' || user?.role === 'PLATFORM_ADMIN') && (
              <>
                <Link
                  href="/pools"
                  className="block p-6 bg-gray-800 rounded-lg border border-gray-700 hover:border-gray-600 transition"
                >
                  <h3 className="text-lg font-semibold mb-2">Pools</h3>
                  <p className="text-gray-400 text-sm">Manage loan pools</p>
                </Link>

                <Link
                  href="/securitizations"
                  className="block p-6 bg-gray-800 rounded-lg border border-gray-700 hover:border-gray-600 transition"
                >
                  <h3 className="text-lg font-semibold mb-2">Securitizations</h3>
                  <p className="text-gray-400 text-sm">View and manage securitizations</p>
                </Link>
              </>
            )}

            {(user?.role === 'INVESTOR' || user?.role === 'FUND_MANAGER' || user?.role === 'PLATFORM_ADMIN') && (
              <>
                <Link
                  href="/marketplace"
                  className="block p-6 bg-gray-800 rounded-lg border border-gray-700 hover:border-gray-600 transition"
                >
                  <h3 className="text-lg font-semibold mb-2">Marketplace</h3>
                  <p className="text-gray-400 text-sm">Browse available securitizations</p>
                </Link>

                <Link
                  href="/portfolio"
                  className="block p-6 bg-gray-800 rounded-lg border border-gray-700 hover:border-gray-600 transition"
                >
                  <h3 className="text-lg font-semibold mb-2">Portfolio</h3>
                  <p className="text-gray-400 text-sm">View your investments and holdings</p>
                </Link>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}
