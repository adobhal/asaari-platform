'use client';

import { useEffect, useState } from 'react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { api } from '@/lib/api';
import Link from 'next/link';

function SecuritizationsContent() {
  const [securitizations, setSecuritizations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadSecuritizations();
  }, []);

  const loadSecuritizations = async () => {
    try {
      setLoading(true);
      const result = await api.getSecuritizations();
      setSecuritizations(result.securitizations || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load securitizations');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">Loading securitizations...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <div className="max-w-7xl mx-auto p-8">
        <h1 className="text-3xl font-bold mb-6">Securitizations</h1>

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {securitizations.length === 0 ? (
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-8 text-center">
            <p className="text-gray-400 mb-4">No securitizations found</p>
            <Link href="/pools" className="text-blue-400 hover:text-blue-300">
              Create a pool first
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {securitizations.map((sec) => (
              <Link
                key={sec.id}
                href={`/securitizations/${sec.id}`}
                className="block bg-gray-800 rounded-lg border border-gray-700 p-6 hover:border-gray-600 transition"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xl font-semibold mb-2">{sec.name}</h3>
                    <p className="text-gray-400 text-sm mb-4">{sec.description || 'No description'}</p>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">Senior:</span>{' '}
                        <span className="font-medium">${Number(sec.seniorCapital).toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Mezzanine:</span>{' '}
                        <span className="font-medium">${Number(sec.mezzanineCapital).toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Junior:</span>{' '}
                        <span className="font-medium">${Number(sec.juniorCapital).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded text-sm font-medium ${
                    sec.status === 'OPEN' ? 'bg-green-100 text-green-800' :
                    sec.status === 'FUNDED' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {sec.status}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SecuritizationsPage() {
  return (
    <ProtectedRoute>
      <SecuritizationsContent />
    </ProtectedRoute>
  );
}
