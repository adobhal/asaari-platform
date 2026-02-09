'use client';

interface PeriodReturn {
  period: number;
  amount: number;
  yield: number;
}

interface TrancheReturnsData {
  type: 'SENIOR' | 'MEZZANINE' | 'JUNIOR';
  capital: number;
  couponBps: number;
  targetYield?: number;
  ytdYield: number;
  periods: PeriodReturn[];
  borderColor: string;
  description: string;
}

interface TrancheReturnsProps {
  tranches: TrancheReturnsData[];
}

export function TrancheReturns({ tranches }: TrancheReturnsProps) {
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
  const riskDescriptions = {
    SENIOR: 'Protected / Lower Risk',
    MEZZANINE: 'Subordinated / Medium Risk',
    JUNIOR: 'First-Loss / Higher Risk',
  };

  const trancheColorMap: Record<string, { text: string; bg: string; border: string }> = {
    'border-senior': { text: 'text-senior', bg: 'bg-senior-dim', border: 'border-senior' },
    'border-mezzanine': { text: 'text-mezzanine', bg: 'bg-mezzanine-dim', border: 'border-mezzanine' },
    'border-junior': { text: 'text-junior', bg: 'bg-junior-dim', border: 'border-junior' },
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-card-heading font-semibold mb-2">Tranche Returns</h2>
        <p className="blurb">
          Tranche returns are determined by their position in the waterfall: senior tranches receive priority payments
          and bear lower risk, while junior tranches absorb first losses and earn residual returns.
        </p>
        <p className="text-small text-muted mt-2">
          YTD Ann. Yield = (total period payments ÷ capital) × (12 ÷ periods). Compared to target annual yield.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {tranches.map((tranche) => {
          const totalCapital = tranches.reduce((sum, t) => sum + t.capital, 0);
          const percentage = (tranche.capital / totalCapital) * 100;
          const isAboveTarget = tranche.targetYield ? tranche.ytdYield >= tranche.targetYield : false;
          const colors = trancheColorMap[tranche.borderColor] || trancheColorMap['border-senior'];

          return (
            <div key={tranche.type} className={`card border-l-4 ${colors.border} pl-5`}>
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className={`text-card-heading font-semibold ${colors.text}`}>{typeLabels[tranche.type]}</h3>
                  <span className="pill text-xs">
                    {defaultRatings[tranche.type]}
                  </span>
                </div>
                <div className="text-small text-muted font-mono mb-1">BTC-ABS-{typeCodes[tranche.type]}</div>
                <div className="text-small text-muted">
                  {riskDescriptions[tranche.type]} · {percentage.toFixed(0)}% of capital stack
                </div>
                <div className="text-lg font-semibold mt-2" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  ${(tranche.capital / 1000000).toFixed(2)}M
                </div>
              </div>

              {/* YTD Yield Box */}
              <div className={`border ${colors.border} rounded p-4 mb-4 ${colors.bg}`}>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-small text-muted">YTD Ann. Yield</span>
                  <span className="text-xl font-bold" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {tranche.ytdYield.toFixed(2)}%
                  </span>
                </div>
                {tranche.targetYield && (
                  <div className="flex items-center justify-between">
                    <span className="text-tiny text-muted">vs target {tranche.targetYield}%</span>
                    <span
                      className={`px-2 py-1 rounded text-xs font-semibold ${
                        isAboveTarget ? 'bg-success-dim text-success' : 'bg-danger-dim text-danger'
                      }`}
                    >
                      {isAboveTarget ? 'Above target' : 'Below target'}
                    </span>
                  </div>
                )}
              </div>

              {/* Description */}
              <p className="text-small text-text-soft mb-4">{tranche.description}</p>

              {/* Period Returns Table */}
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th className="text-left">PERIOD</th>
                      <th className="text-right numeric">AMOUNT</th>
                      <th className="text-right numeric">YIELD</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tranche.periods.map((period) => (
                      <tr key={period.period}>
                        <td>P{period.period}</td>
                        <td className="text-right numeric">${period.amount.toLocaleString()}</td>
                        <td className={`text-right numeric ${period.yield >= 0 ? 'text-success' : 'text-danger'}`}>
                          {period.yield.toFixed(2)}%
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-border font-semibold">
                      <td>ANN.</td>
                      <td className="text-right numeric">
                        ${tranche.periods.reduce((sum, p) => sum + p.amount, 0).toLocaleString()}
                      </td>
                      <td className={`text-right numeric ${tranche.ytdYield >= 0 ? 'text-success' : 'text-danger'}`}>
                        {tranche.ytdYield.toFixed(2)}%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
