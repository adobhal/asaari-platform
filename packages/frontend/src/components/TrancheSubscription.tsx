'use client';

import { useState } from 'react';
import { api } from '@/lib/api';

interface Tranche {
  id: string;
  type: string;
  capital: number;
  funded: number;
  couponBps: number;
  minSubscription?: number;
  maxSubscription?: number;
  tokenSymbol?: string;
  tokenName?: string;
  isFullyFunded: boolean;
}

interface TrancheSubscriptionProps {
  securitizationId: string;
  tranches: Tranche[];
  userPositions?: Record<string, number>;
  onSubscribe?: () => void;
}

export function TrancheSubscription({
  securitizationId,
  tranches,
  userPositions = {},
  onSubscribe,
}: TrancheSubscriptionProps) {
  const [selectedTrancheId, setSelectedTrancheId] = useState<string>('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const selectedTranche = tranches.find((t) => t.id === selectedTrancheId);
  const remaining = selectedTranche
    ? selectedTranche.capital - selectedTranche.funded
    : 0;

  const handleSubscribe = async () => {
    if (!selectedTrancheId || !amount) {
      setError('Please select a tranche and enter an amount');
      return;
    }

    const amountNum = Number(amount);
    if (amountNum > remaining) {
      setError(`Amount exceeds remaining capacity: $${remaining.toLocaleString()}`);
      return;
    }

    setError('');
    setLoading(true);

    try {
      await api.createSubscription({
        securitizationId,
        trancheId: selectedTrancheId,
        address: '0xDemo...Wallet', // In real app, get from wallet connection
        amount: amountNum,
        paymentMethod: 'WIRE',
      });

      setSuccess(`Subscribed: $${amountNum.toLocaleString()} ${selectedTranche?.tokenSymbol || ''} tokens minted.`);
      setAmount('');
      if (onSubscribe) {
        onSubscribe();
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Subscription failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <div className="mb-4">
        <div className="text-small text-text-soft mb-2 font-mono">Wallet: 0xDemo...Wallet</div>
        <div className="pill text-tiny mb-4">DEMO</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-4 mb-6">
        <div>
          <label className="form-label">TRANCHE</label>
          <select
            value={selectedTrancheId}
            onChange={(e) => {
              setSelectedTrancheId(e.target.value);
              setError('');
              setSuccess('');
            }}
            className="form-select"
          >
            <option value="">Select tranche</option>
            {tranches.map((tranche) => (
              <option key={tranche.id} value={tranche.id}>
                {tranche.tokenName || `${tranche.type} (${tranche.tokenSymbol})`}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="form-label">AMOUNT (USDC)</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setError('');
            }}
            placeholder="e.g. 10000"
            className="form-input"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          />
        </div>

        <div className="flex items-end">
          <button
            onClick={handleSubscribe}
            disabled={loading || !selectedTrancheId || !amount || selectedTranche?.isFullyFunded}
            className="btn-primary"
          >
            {loading ? 'Subscribing...' : 'Subscribe'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-danger-dim border border-danger text-danger px-4 py-3 rounded text-small">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 bg-success-dim border border-success text-success px-4 py-3 rounded text-small">
          {success}
        </div>
      )}

      {selectedTranche && (
        <div className="text-tiny text-muted mb-4">
          Remaining capacity: ${remaining.toLocaleString()}
          {selectedTranche.minSubscription && (
            <> | Min: ${selectedTranche.minSubscription.toLocaleString()}</>
          )}
          {selectedTranche.maxSubscription && (
            <> | Max: ${selectedTranche.maxSubscription.toLocaleString()}</>
          )}
        </div>
      )}

      {/* Your Positions */}
      <div className="mt-6 pt-6 border-t border-border">
        <h4 className="text-small font-semibold mb-3 uppercase tracking-wider text-muted">YOUR POSITIONS</h4>
        <div className="grid grid-cols-3 gap-4">
          {tranches.map((tranche) => {
            const position = userPositions[tranche.id] || 0;
            return (
              <div key={tranche.id}>
                <div className="text-tiny text-muted mb-1">{tranche.type}</div>
                <div className="text-small font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  ${(position / 1000000).toFixed(2)}M
                </div>
                <div className="text-tiny text-muted font-mono">{tranche.tokenSymbol}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
