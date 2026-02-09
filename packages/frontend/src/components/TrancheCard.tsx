'use client';

interface TrancheCardProps {
  type: 'SENIOR' | 'MEZZANINE' | 'JUNIOR';
  capital: number;
  funded: number;
  couponBps: number;
  rating?: string;
  description: string;
  percentage: number;
  borderColor: string;
}

export function TrancheCard({
  type,
  capital,
  funded,
  couponBps,
  rating,
  description,
  percentage,
  borderColor,
}: TrancheCardProps) {
  const fundedPct = (funded / capital) * 100;
  const typeLabels = {
    SENIOR: 'Class A Senior Notes',
    MEZZANINE: 'Class B Mezzanine Notes',
    JUNIOR: 'Junior Certificates',
  };
  const typeCodes = {
    SENIOR: 'SNR',
    MEZZANINE: 'MEZ',
    JUNIOR: 'JNR',
  };
  const defaultRatings = {
    SENIOR: 'AA',
    MEZZANINE: 'BBB',
    JUNIOR: 'NR',
  };

  const trancheColors = {
    SENIOR: { text: 'text-senior', bg: 'bg-senior-dim', border: 'border-senior' },
    MEZZANINE: { text: 'text-mezzanine', bg: 'bg-mezzanine-dim', border: 'border-mezzanine' },
    JUNIOR: { text: 'text-junior', bg: 'bg-junior-dim', border: 'border-junior' },
  };

  const colors = trancheColors[type];

  return (
    <div className={`card border-l-4 ${colors.border} pl-5`}>
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className={`text-card-heading font-semibold ${colors.text}`}>{typeLabels[type]}</h3>
          {rating && (
            <span className="pill text-xs">
              {rating || defaultRatings[type]}
            </span>
          )}
        </div>
        <div className="text-small text-muted font-mono mb-1">BTC-ABS-{typeCodes[type]}</div>
        <div className="text-small text-muted">{percentage.toFixed(0)}% of capital</div>
      </div>

      <div className="mb-4">
        <div className="text-lg font-semibold mb-1" style={{ fontVariantNumeric: 'tabular-nums' }}>
          ${(capital / 1000000).toFixed(2)}M
        </div>
        <div className="text-small text-muted">Capital Amount</div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4 text-small">
        <div>
          <div className="text-muted mb-1">Coupon Rate</div>
          <div className="font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {(couponBps / 100).toFixed(2)}%
          </div>
        </div>
        <div>
          <div className="text-muted mb-1">Target Yield</div>
          <div className="font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {type === 'SENIOR' ? '6.00%' : type === 'MEZZANINE' ? '8.00%' : '10.00%'}
          </div>
        </div>
      </div>

      <p className="text-small text-text-soft mb-4">{description}</p>

      <div className="pt-4 border-t border-border">
        <div className="text-small text-muted mb-2">Funded: ${(funded / 1000000).toFixed(2)}M ({fundedPct.toFixed(1)}%)</div>
        <div className="w-full bg-surface-elevated rounded-full h-2">
          <div
            className={`h-2 rounded-full ${colors.bg}`}
            style={{ width: `${Math.min(fundedPct, 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
