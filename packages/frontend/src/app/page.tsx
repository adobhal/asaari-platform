'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/auth-store';
import Link from 'next/link';

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, checkAuth, isLoading } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <main className="min-h-screen p-8 flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-8 bg-gray-900">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold mb-4 text-white">
          Asaari
        </h1>
        <p className="text-lg text-gray-400 mb-8">
          Create loan pools, structure them into tranches, and enable investments.
        </p>
        <div className="bg-gray-800 p-6 rounded-lg border border-gray-700 mb-8">
          <h2 className="text-2xl font-semibold mb-4 text-white">Get Started</h2>
          <div className="space-y-4">
            <Link
              href="/login"
              className="block px-6 py-3 bg-blue-600 text-white rounded hover:bg-blue-700 text-center"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="block px-6 py-3 bg-gray-700 text-white rounded hover:bg-gray-600 text-center"
            >
              Create Account
            </Link>
          </div>
        </div>
        <div className="bg-gray-800 p-6 rounded-lg border border-gray-700">
          <h2 className="text-xl font-semibold mb-4 text-white">Features</h2>
          <ul className="list-disc list-inside space-y-2 text-gray-400">
            <li>Create and manage loan pools</li>
            <li>Structure pools into tranches (Senior, Mezzanine, Junior)</li>
            <li>Subscribe to tranches as an investor</li>
            <li>Track funding progress and subscriptions</li>
          </ul>
        </div>
      </div>
    </main>
  );
}
