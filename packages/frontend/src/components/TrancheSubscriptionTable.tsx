'use client';

interface Tranche {
  id: string;
  type: string;
  capital: number;
  funded: number;
  tokenSymbol?: string;
}

interface TrancheSubscriptionTableProps {
  tranches: Tranche[];
}

export function TrancheSubscriptionTable({ tranches }: TrancheSubscriptionTableProps) {
  const getTrancheColor = (type: string) => {
    if (type.includes('SENIOR')) return 'tranche-senior';
    if (type.includes('MEZZANINE')) return 'tranche-mezzanine';
    if (type.includes('JUNIOR')) return 'tranche-junior';
    return '';
  };

  return (
    <div className="card">
      <h2 className="mb-2">Tranche subscription</h2>
      <p className="blurb">
        Total = tranche size (authorized). On-chain = tokenized supply. Off-chain = subscribed but not yet tokenized.
      </p>

      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th className="text-left">TRANCHE</th>
              <th className="text-right numeric">ON-CHAIN</th>
              <th className="text-right numeric">OFF-CHAIN</th>
              <th className="text-right numeric">TOTAL</th>
            </tr>
          </thead>
          <tbody>
            {tranches.map((tranche) => {
              const onChain = tranche.funded; // For MVP, all funded is considered on-chain
              const offChain = 0; // No off-chain subscriptions yet
              const total = tranche.capital;

              return (
                <tr key={tranche.id}>
                  <td>
                    <div className={`font-medium ${getTrancheColor(tranche.type)}`}>{tranche.type}</div>
                    <div className="text-tiny text-muted font-mono">{tranche.tokenSymbol}</div>
                  </td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${(onChain / 1000000).toFixed(2)}M
                  </td>
                  <td className="text-right numeric text-muted" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${(offChain / 1000000).toFixed(2)}M
                  </td>
                  <td className="text-right numeric font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${(total / 1000000).toFixed(2)}M
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
