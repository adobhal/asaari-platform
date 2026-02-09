'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/auth-store';
import Link from 'next/link';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const testAccounts = [
    { email: 'admin@multipool.com', role: 'PLATFORM_ADMIN', password: 'password123', description: 'Full system access' },
    { email: 'manager@multipool.com', role: 'POOL_MANAGER', password: 'password123', description: 'Manage pools & securitizations' },
    { email: 'manager2@multipool.com', role: 'POOL_MANAGER', password: 'password123', description: 'Manage pools & securitizations' },
    { email: 'originator@multipool.com', role: 'ORIGINATOR', password: 'password123', description: 'Create and manage pools' },
    { email: 'originator2@multipool.com', role: 'ORIGINATOR', password: 'password123', description: 'Create and manage pools' },
    { email: 'fundmanager@multipool.com', role: 'FUND_MANAGER', password: 'password123', description: 'View marketplace & subscribe' },
    { email: 'investor@multipool.com', role: 'INVESTOR', password: 'password123', description: 'View marketplace & subscribe' },
    { email: 'investor2@multipool.com', role: 'INVESTOR', password: 'password123', description: 'View marketplace & subscribe' },
  ];

  const handleQuickLogin = (testEmail: string, testPassword: string) => {
    setEmail(testEmail);
    setPassword(testPassword);
  };

  const formatRole = (role: string) => {
    return role.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg py-12 px-4">
      <div className="max-w-5xl w-full space-y-6">
        {/* Login Form */}
        <div className="max-w-md mx-auto">
          <div className="card">
            <div>
              <h2 className="text-card-heading font-bold text-center mb-2">Sign in</h2>
              <p className="text-small text-center text-text-soft">
                Or{' '}
                <Link href="/register" className="text-accent hover:text-accent-hover transition-colors">
                  create a new account
                </Link>
              </p>
            </div>

            <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
              {error && (
                <div className="bg-danger-dim border border-danger text-danger px-4 py-3 rounded-sm">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="email" className="form-label">
                  Email address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="form-input"
                  placeholder="user@example.com"
                />
              </div>

              <div>
                <label htmlFor="password" className="form-label">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="form-input"
                  placeholder="••••••••"
                />
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full"
                >
                  {loading ? 'Signing in...' : 'Sign in'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Test Accounts Section */}
        <div className="card">
          <h3 className="text-card-heading font-bold mb-2">Test Accounts</h3>
          <p className="text-small text-text-soft mb-4">
            Click any account below to quickly fill in the login form. All accounts use password: <span className="font-mono text-accent">password123</span>
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {testAccounts.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => handleQuickLogin(account.email, account.password)}
                className="text-left px-4 py-3 bg-surface-elevated border border-border rounded-sm hover:border-accent transition-colors group"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="text-small font-medium text-text group-hover:text-accent transition-colors mb-1">
                      {account.email}
                    </div>
                    <div className="text-xs text-muted mb-1">
                      {formatRole(account.role)}
                    </div>
                    <div className="text-xs text-text-soft">
                      {account.description}
                    </div>
                  </div>
                  <div className="text-xs text-muted font-mono ml-4">
                    {account.password}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
