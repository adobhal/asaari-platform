'use client';

interface PoolCharacteristics {
  totalPrincipal: number;
  numLoans: number;
  weightedAvgRate: number;
  annualInterestIncome?: number;
  monthlyInterestIncome?: number;
  reserveBalance?: number;
  reserveTopupPct?: number;
}

interface CapitalStructure {
  seniorCapital: number;
  mezzanineCapital: number;
  juniorCapital: number;
  totalCapital: number;
}

interface PaymentWaterfall {
  reserveTopup: number;
  seniorCoupon: number;
  mezzanineCoupon: number;
  juniorResidual: number;
  totalInterest: number;
  netAvailable: number;
}

interface PerformanceSummary {
  senior: { principal: number; interest: number; capitalReturn: number; totalReturn: number; yield: number };
  mezzanine: { principal: number; interest: number; capitalReturn: number; totalReturn: number; yield: number };
  junior: { principal: number; interest: number; capitalReturn: number; totalReturn: number; yield: number };
}

interface SecuritizationOverviewProps {
  pool: PoolCharacteristics;
  capital: CapitalStructure;
  waterfall?: PaymentWaterfall;
  performance?: PerformanceSummary;
}

export function SecuritizationOverview({
  pool,
  capital,
  waterfall,
  performance,
}: SecuritizationOverviewProps) {
  const totalCapital = capital.totalCapital || capital.seniorCapital + capital.mezzanineCapital + capital.juniorCapital;
  const seniorPct = (capital.seniorCapital / totalCapital) * 100;
  const mezzaninePct = (capital.mezzanineCapital / totalCapital) * 100;
  const juniorPct = (capital.juniorCapital / totalCapital) * 100;

  const seniorEnhancement = ((capital.mezzanineCapital + capital.juniorCapital) / totalCapital) * 100;
  const mezzanineEnhancement = (capital.juniorCapital / totalCapital) * 100;

  // Calculate theoretical interest income if not provided
  const annualInterest = pool.annualInterestIncome || (pool.totalPrincipal * pool.weightedAvgRate) / 10000;
  const monthlyInterest = pool.monthlyInterestIncome || annualInterest / 12;
  const reserveTopup = pool.reserveTopupPct ? (monthlyInterest * pool.reserveTopupPct) : monthlyInterest * 0.05;

  // Calculate waterfall if not provided
  const calculatedWaterfall: PaymentWaterfall = waterfall || {
    reserveTopup: reserveTopup * 12,
    seniorCoupon: (capital.seniorCapital * (pool.weightedAvgRate * 0.4) / 10000) * 12, // Simplified
    mezzanineCoupon: (capital.mezzanineCapital * (pool.weightedAvgRate * 0.8) / 10000) * 12,
    juniorResidual: annualInterest - reserveTopup * 12 - (capital.seniorCapital * (pool.weightedAvgRate * 0.4) / 10000) * 12 - (capital.mezzanineCapital * (pool.weightedAvgRate * 0.8) / 10000) * 12,
    totalInterest: annualInterest,
    netAvailable: annualInterest - reserveTopup * 12,
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-card-heading font-semibold mb-2">Securitization Overview</h2>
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
          {pool.reserveBalance !== undefined && (
            <>
              <div>
                <div className="text-small text-muted mb-1">Reserve Account Balance</div>
                <div className="text-lg font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  ${pool.reserveBalance.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-small text-muted mb-1">Reserve Top-Up Rate</div>
                <div className="text-lg font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {pool.reserveTopupPct ? (pool.reserveTopupPct * 100).toFixed(1) : 5}% of remittance
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Capital Structure */}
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
                  ${(capital.seniorCapital / 1000000).toFixed(2)}M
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
                  ${(capital.mezzanineCapital / 1000000).toFixed(2)}M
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
                  ${(capital.juniorCapital / 1000000).toFixed(2)}M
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
                  ${calculatedWaterfall.reserveTopup.toLocaleString()}
                </td>
                <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {((calculatedWaterfall.reserveTopup / calculatedWaterfall.totalInterest) * 100).toFixed(1)}%
                </td>
              </tr>
              <tr>
                <td className="tranche-senior">2. Senior Notes Coupon</td>
                <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  ${calculatedWaterfall.seniorCoupon.toLocaleString()}
                </td>
                <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {((calculatedWaterfall.seniorCoupon / calculatedWaterfall.netAvailable) * 100).toFixed(1)}%
                </td>
              </tr>
              <tr>
                <td className="tranche-mezzanine">3. Mezzanine Notes Coupon</td>
                <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  ${calculatedWaterfall.mezzanineCoupon.toLocaleString()}
                </td>
                <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {((calculatedWaterfall.mezzanineCoupon / calculatedWaterfall.netAvailable) * 100).toFixed(1)}%
                </td>
              </tr>
              <tr>
                <td className="tranche-junior">4. Junior Certificates Residual</td>
                <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  ${calculatedWaterfall.juniorResidual.toLocaleString()}
                </td>
                <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {((calculatedWaterfall.juniorResidual / calculatedWaterfall.netAvailable) * 100).toFixed(1)}%
                </td>
              </tr>
              <tr className="border-t border-border">
                <td>Total Interest Collections</td>
                <td className="text-right numeric font-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  ${calculatedWaterfall.totalInterest.toLocaleString()}
                </td>
                <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  100.0%
                </td>
              </tr>
              <tr>
                <td>Less: Reserve Top-Up</td>
                <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  -${calculatedWaterfall.reserveTopup.toLocaleString()}
                </td>
                <td className="text-right numeric">—</td>
              </tr>
              <tr className="border-t-2 border-border font-semibold">
                <td>Net Available for Distribution</td>
                <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  ${calculatedWaterfall.netAvailable.toLocaleString()}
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
      {performance && (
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
                    ${(performance.senior.principal / 1000000).toFixed(2)}M
                  </td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${(performance.senior.interest / 1000000).toFixed(2)}M
                  </td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${(performance.senior.capitalReturn / 1000000).toFixed(2)}M
                  </td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${(performance.senior.totalReturn / 1000000).toFixed(2)}M
                  </td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {performance.senior.yield.toFixed(2)}%
                  </td>
                </tr>
                <tr>
                  <td className="font-medium tranche-mezzanine">Mezzanine Notes</td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${(performance.mezzanine.principal / 1000000).toFixed(2)}M
                  </td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${(performance.mezzanine.interest / 1000000).toFixed(2)}M
                  </td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${(performance.mezzanine.capitalReturn / 1000000).toFixed(2)}M
                  </td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${(performance.mezzanine.totalReturn / 1000000).toFixed(2)}M
                  </td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {performance.mezzanine.yield.toFixed(2)}%
                  </td>
                </tr>
                <tr>
                  <td className="font-medium tranche-junior">Junior Certificates</td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${(performance.junior.principal / 1000000).toFixed(2)}M
                  </td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${(performance.junior.interest / 1000000).toFixed(2)}M
                  </td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${(performance.junior.capitalReturn / 1000000).toFixed(2)}M
                  </td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${(performance.junior.totalReturn / 1000000).toFixed(2)}M
                  </td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {performance.junior.yield.toFixed(2)}%
                  </td>
                </tr>
                <tr className="border-t-2 border-border font-semibold">
                  <td>Total</td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${((performance.senior.principal + performance.mezzanine.principal + performance.junior.principal) / 1000000).toFixed(2)}M
                  </td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${((performance.senior.interest + performance.mezzanine.interest + performance.junior.interest) / 1000000).toFixed(2)}M
                  </td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${((performance.senior.capitalReturn + performance.mezzanine.capitalReturn + performance.junior.capitalReturn) / 1000000).toFixed(2)}M
                  </td>
                  <td className="text-right numeric" style={{ fontVariantNumeric: 'tabular-nums' }}>
                    ${((performance.senior.totalReturn + performance.mezzanine.totalReturn + performance.junior.totalReturn) / 1000000).toFixed(2)}M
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
      )}
    </div>
  );
}
