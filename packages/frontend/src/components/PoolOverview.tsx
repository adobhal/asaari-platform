'use client';

interface PoolOverviewProps {
  pool: {
    totalPrincipal: number;
    numLoans: number;
    weightedAvgRate: number;
    avgLoanSize?: number;
    avgLtv?: number;
    totalCollateralValue?: number;
    collateralType?: string;
  };
  securitizations?: Array<{
    id: string;
    name: string;
    seniorCapital: number;
    mezzanineCapital: number;
    juniorCapital: number;
    seniorCouponBps: number;
    mezzanineCouponBps: number;
    reserveTopupPct: number;
    reserveCapPct: number;
    status: string;
  }>;
}

export function PoolOverview({ pool, securitizations = [] }: PoolOverviewProps) {
  // Calculate theoretical interest income
  const annualInterest = (pool.totalPrincipal * pool.weightedAvgRate) / 10000;
  const monthlyInterest = annualInterest / 12;
  const reserveTopupPct = 0.05; // Default 5%
  const monthlyReserveTopup = monthlyInterest * reserveTopupPct;

  // Get the first active/open securitization for capital structure display
  const activeSecuritization = securitizations.find(
    (sec) => sec.status === 'OPEN' || sec.status === 'ACTIVE' || sec.status === 'FUNDED'
  ) || securitizations[0];

  const totalCapital = activeSecuritization
    ? activeSecuritization.seniorCapital +
      activeSecuritization.mezzanineCapital +
      activeSecuritization.juniorCapital
    : 0;

  // Calculate capital structure percentages
  const seniorPct = activeSecuritization ? (activeSecuritization.seniorCapital / totalCapital) * 100 : 0;
  const mezzaninePct = activeSecuritization ? (activeSecuritization.mezzanineCapital / totalCapital) * 100 : 0;
  const juniorPct = activeSecuritization ? (activeSecuritization.juniorCapital / totalCapital) * 100 : 0;

  const seniorEnhancement = activeSecuritization
    ? ((activeSecuritization.mezzanineCapital + activeSecuritization.juniorCapital) / totalCapital) * 100
    : 0;
  const mezzanineEnhancement = activeSecuritization
    ? (activeSecuritization.juniorCapital / totalCapital) * 100
    : 0;

  // Calculate payment waterfall (12-month simulation)
  const reserveTopup12Month = monthlyReserveTopup * 12;
  const seniorCoupon12Month = activeSecuritization
    ? (activeSecuritization.seniorCapital * activeSecuritization.seniorCouponBps) / 10000 / 12 * 12
    : 0;
  const mezzanineCoupon12Month = activeSecuritization
    ? (activeSecuritization.mezzanineCapital * activeSecuritization.mezzanineCouponBps) / 10000 / 12 * 12
    : 0;
  const juniorResidual = annualInterest - reserveTopup12Month - seniorCoupon12Month - mezzanineCoupon12Month;
  const netAvailable = annualInterest - reserveTopup12Month;

  // Calculate performance summary (simplified)
  const seniorPrincipal = activeSecuritization?.seniorCapital || 0;
  const seniorInterest = seniorCoupon12Month;
  const seniorCapitalReturn = seniorPrincipal;
  const seniorTotalReturn = seniorInterest + seniorCapitalReturn;
  const seniorYield = seniorPrincipal > 0 ? (seniorTotalReturn / seniorPrincipal) * 100 : 0;

  const mezzaninePrincipal = activeSecuritization?.mezzanineCapital || 0;
  const mezzanineInterest = mezzanineCoupon12Month;
  const mezzanineCapitalReturn = mezzaninePrincipal;
  const mezzanineTotalReturn = mezzanineInterest + mezzanineCapitalReturn;
  const mezzanineYield = mezzaninePrincipal > 0 ? (mezzanineTotalReturn / mezzaninePrincipal) * 100 : 0;

  const juniorPrincipal = activeSecuritization?.juniorCapital || 0;
  const juniorInterest = Math.max(0, juniorResidual);
  const juniorCapitalReturn = juniorPrincipal;
  const juniorTotalReturn = juniorInterest + juniorCapitalReturn;
  const juniorYield = juniorPrincipal > 0 ? (juniorTotalReturn / juniorPrincipal) * 100 : 0;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-card-heading font-semibold mb-2">Pool Overview</h2>
        <p className="blurb">
          Complete structured finance overview: pool characteristics, capital structure, payment waterfall, and performance metrics.
        </p>
      </div>

      {/* Pool Characteristics */}
      <div className="card">
        <h3 className="text-lg font-bold mb-4">1. Pool Characteristics</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-small text-muted mb-1">Pool Principal Balance</div>
            <div className="text-lg font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
              ${(pool.totalPrincipal / 1000000).toFixed(2)}M
            </div>
          </div>
          <div>
            <div className="text-small text-muted mb-1">Number of Loans</div>
            <div className="text-lg font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {pool.numLoans}
            </div>
          </div>
          <div>
            <div className="text-small text-muted mb-1">Weighted Average Coupon (bps)</div>
            <div className="text-lg font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {pool.weightedAvgRate}
            </div>
          </div>
          <div>
            <div className="text-small text-muted mb-1">Weighted Average Coupon (%)</div>
            <div className="text-lg font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {(pool.weightedAvgRate / 100).toFixed(2)}%
            </div>
          </div>
          <div>
            <div className="text-small text-muted mb-1">Annual Interest Income (Theoretical)</div>
            <div className="text-lg font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
              ${(annualInterest / 1000000).toFixed(2)}M
            </div>
          </div>
          <div>
            <div className="text-small text-muted mb-1">Monthly Interest Income (Theoretical)</div>
            <div className="text-lg font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
              ${monthlyInterest.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-small text-muted mb-1">Reserve Top-Up Rate</div>
            <div className="text-lg font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {(reserveTopupPct * 100).toFixed(1)}% of remittance
            </div>
          </div>
          <div>
            <div className="text-small text-muted mb-1">Monthly Reserve Top-Up (Theoretical)</div>
            <div className="text-lg font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
              ${monthlyReserveTopup.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Capital Structure - Only show if there's a securitization */}
      {activeSecuritization && (
        <>
          <div className="card">
            <h3 className="text-lg font-bold mb-4">2. Capital Structure</h3>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th className="text-left">TRANCHE</th>
                    <th className="text-right numeric">PRINCIPAL AMOUNT</th>
                    <th className="text-right numeric">% OF TOTAL</th>
                    <th className="text-right numeric">CREDIT ENHANCEMENT</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-medium tranche-senior">Senior Notes</td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(activeSecuritization.seniorCapital / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {seniorPct.toFixed(1)}%
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {seniorEnhancement.toFixed(1)}%
                    </td>
                  </tr>
                  <tr>
                    <td className="font-medium tranche-mezzanine">Mezzanine Notes</td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(activeSecuritization.mezzanineCapital / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {mezzaninePct.toFixed(1)}%
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {mezzanineEnhancement.toFixed(1)}%
                    </td>
                  </tr>
                  <tr>
                    <td className="font-medium tranche-junior">Junior Certificates</td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(activeSecuritization.juniorCapital / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {juniorPct.toFixed(1)}%
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      0.0%
                    </td>
                  </tr>
                  <tr className="border-t-2 border-border font-semibold">
                    <td>Total Issuance</td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(totalCapital / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      100.0%
                    </td>
                    <td className="text-right numeric">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-tiny text-muted mt-4">
              Credit enhancement represents subordination levels protecting each tranche. Senior notes benefit from{' '}
              {seniorEnhancement.toFixed(1)}% subordination (mezzanine + junior), mezzanine notes benefit from{' '}
              {mezzanineEnhancement.toFixed(1)}% subordination (junior).
            </p>
          </div>

          {/* Payment Waterfall */}
          <div className="card">
            <h3 className="text-lg font-bold mb-4">3. Payment Waterfall (12-Month Simulation)</h3>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th className="text-left">PAYMENT PRIORITY</th>
                    <th className="text-right numeric">12-MONTH TOTAL</th>
                    <th className="text-right numeric">% OF NET CASHFLOW</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>1. Reserve Account Top-Up</td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${reserveTopup12Month.toLocaleString()}
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {((reserveTopup12Month / annualInterest) * 100).toFixed(1)}%
                    </td>
                  </tr>
                  <tr>
                    <td className="tranche-senior">2. Senior Notes Coupon</td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${seniorCoupon12Month.toLocaleString()}
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {netAvailable > 0 ? ((seniorCoupon12Month / netAvailable) * 100).toFixed(1) : '0.0'}%
                    </td>
                  </tr>
                  <tr>
                    <td className="tranche-mezzanine">3. Mezzanine Notes Coupon</td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${mezzanineCoupon12Month.toLocaleString()}
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {netAvailable > 0 ? ((mezzanineCoupon12Month / netAvailable) * 100).toFixed(1) : '0.0'}%
                    </td>
                  </tr>
                  <tr>
                    <td className="tranche-junior">4. Junior Certificates Residual</td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${Math.max(0, juniorResidual).toLocaleString()}
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {netAvailable > 0 ? ((Math.max(0, juniorResidual) / netAvailable) * 100).toFixed(1) : '0.0'}%
                    </td>
                  </tr>
                  <tr className="border-t border-border">
                    <td>Total Interest Collections</td>
                    <td className="text-right numeric font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${annualInterest.toLocaleString()}
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      100.0%
                    </td>
                  </tr>
                  <tr>
                    <td>Less: Reserve Top-Up</td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      -${reserveTopup12Month.toLocaleString()}
                    </td>
                    <td className="text-right numeric">—</td>
                  </tr>
                  <tr className="border-t-2 border-border font-semibold">
                    <td>Net Available for Distribution</td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${netAvailable.toLocaleString()}
                    </td>
                    <td className="text-right numeric">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-tiny text-muted mt-4">
              Payments flow sequentially: reserve top-up first, then senior coupon, mezzanine coupon, and junior residual.
              Senior and mezzanine receive fixed coupon payments; junior receives remaining cashflow after all senior
              obligations are met. Totals reflect actual 12-month simulation period.
            </p>
          </div>

          {/* Performance Summary */}
          <div className="card">
            <h3 className="text-lg font-bold mb-4">4. Performance Summary</h3>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th className="text-left">TRANCHE</th>
                    <th className="text-right numeric">PRINCIPAL</th>
                    <th className="text-right numeric">INTEREST INCOME</th>
                    <th className="text-right numeric">CAPITAL RETURN</th>
                    <th className="text-right numeric">TOTAL RETURN</th>
                    <th className="text-right numeric">YIELD</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-medium tranche-senior">Senior Notes</td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(seniorPrincipal / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(seniorInterest / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(seniorCapitalReturn / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(seniorTotalReturn / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {seniorYield.toFixed(2)}%
                    </td>
                  </tr>
                  <tr>
                    <td className="font-medium tranche-mezzanine">Mezzanine Notes</td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(mezzaninePrincipal / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(mezzanineInterest / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(mezzanineCapitalReturn / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(mezzanineTotalReturn / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {mezzanineYield.toFixed(2)}%
                    </td>
                  </tr>
                  <tr>
                    <td className="font-medium tranche-junior">Junior Certificates</td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(juniorPrincipal / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(juniorInterest / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(juniorCapitalReturn / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(juniorTotalReturn / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {juniorYield.toFixed(2)}%
                    </td>
                  </tr>
                  <tr className="border-t-2 border-border font-semibold">
                    <td>Total</td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(totalCapital / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${((seniorInterest + mezzanineInterest + juniorInterest) / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${(totalCapital / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      ${((seniorTotalReturn + mezzanineTotalReturn + juniorTotalReturn) / 1000000).toFixed(2)}M
                    </td>
                    <td className="text-right numeric">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-tiny text-muted mt-4">
              Performance metrics reflect 12-month simulation period. Interest income represents total coupon payments
              received. Capital return represents principal repayment at maturity. Yield calculated as (Total Return ÷
              Principal) × 100.
            </p>
          </div>
        </>
      )}

      {!activeSecuritization && (
        <div className="card">
          <p className="text-muted text-center py-8">
            No securitizations created yet. Create a securitization to see capital structure, payment waterfall, and performance metrics.
          </p>
        </div>
      )}
    </div>
  );
}
