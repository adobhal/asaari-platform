'use client';

import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/auth-store';
import Link from 'next/link';

export function Navigation() {
  const router = useRouter();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  if (!user) {
    return null;
  }

  // Format role for display
  const formatRole = (role: string) => {
    return role.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  };

  return (
    <nav className="bg-surface border-b border-border sticky top-0 z-50">
      <div className="max-w-container mx-auto px-5">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-6">
            <Link 
              href="/dashboard" 
              className="text-card-heading font-bold text-text hover:text-accent transition-colors"
            >
              Asaari
            </Link>
            <div className="hidden md:flex items-center space-x-4">
              {(user.role === 'POOL_MANAGER' || user.role === 'ORIGINATOR' || user.role === 'PLATFORM_ADMIN') && (
                <>
                  <Link 
                    href="/pools" 
                    className="text-small text-text-soft hover:text-text transition-colors"
                  >
                    Pools
                  </Link>
                  <Link 
                    href="/securitizations" 
                    className="text-small text-text-soft hover:text-text transition-colors"
                  >
                    Securitizations
                  </Link>
                </>
              )}
              {(user.role === 'INVESTOR' || user.role === 'FUND_MANAGER' || user.role === 'PLATFORM_ADMIN') && (
                <>
                  <Link 
                    href="/marketplace" 
                    className="text-small text-text-soft hover:text-text transition-colors"
                  >
                    Marketplace
                  </Link>
                  <Link 
                    href="/portfolio" 
                    className="text-small text-text-soft hover:text-text transition-colors"
                  >
                    Portfolio
                  </Link>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="hidden sm:flex items-center space-x-3">
              <span className="text-small text-text-soft">{user.email}</span>
              <span className="text-xs text-muted">({formatRole(user.role)})</span>
            </div>
            <button
              onClick={handleLogout}
              className="px-4 py-2 text-small font-medium text-text bg-surface-elevated border border-border rounded-sm hover:border-accent transition-colors"
              aria-label="Logout"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
