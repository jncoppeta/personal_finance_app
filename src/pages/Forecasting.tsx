import { useState, useMemo } from 'react';
import { useAppStore } from '../store';
import {
  formatCurrency,
  calculateAnnualGrossIncome,
  calculateRetirementProjection,
  calculateMonthlyGrossIncome,
  calculateMonthlyPreTaxRetirement,
} from '../utils/calculations';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface ProjectionData {
  year: number;
  age?: number;
  retirement: number;
  taxable: number;
  savings: number;
  total: number;
}

interface AccountProjection {
  name: string;
  currentBalance: number;
  monthlyContribution: number;
  projectedBalance: number[];
}

const DEFAULT_RETURN_RATES = {
  retirement: 7, // Long-term stock market average
  taxable: 6,    // Slightly lower for taxable (drag from taxes)
  savings: 4.5,  // HYSA rate
};

export default function Forecasting() {
  const { getActiveScenario } = useAppStore();
  const scenario = getActiveScenario();

  // User-configurable parameters
  const [yearsToProject, setYearsToProject] = useState(30);
  const [currentAge, setCurrentAge] = useState<number | undefined>(undefined);
  const [retirementAge, setRetirementAge] = useState(65);
  const [returnRates, setReturnRates] = useState(DEFAULT_RETURN_RATES);
  const [inflationRate, setInflationRate] = useState(3);
  const [showInflationAdjusted, setShowInflationAdjusted] = useState(false);

  if (!scenario) {
    return (
      <div className="page-content">
        <h1>Investment Forecasting</h1>
        <div className="empty-state">
          <p>No active scenario. Please select or create a scenario first.</p>
        </div>
      </div>
    );
  }

  const annualGross = calculateAnnualGrossIncome(scenario.income);
  const monthlyGross = calculateMonthlyGrossIncome(scenario.income);

  // Calculate current monthly contributions
  const preTaxRetirementMonthly = calculateMonthlyPreTaxRetirement(
    scenario.preTaxDeductions,
    monthlyGross
  );

  const retirementAccountContributions = scenario.retirementAccounts.reduce((total, account) => {
    const projection = calculateRetirementProjection(account, annualGross);
    return total + projection.annualContribution / 12;
  }, 0);

  const totalRetirementMonthly = preTaxRetirementMonthly + retirementAccountContributions;

  const taxableMonthly = scenario.taxableInvestments.reduce(
    (total, inv) => total + inv.monthlyContribution,
    0
  );

  const savingsMonthly = scenario.savingsAccounts.reduce(
    (total, acc) => total + acc.monthlyContribution,
    0
  ) + (scenario.emergencyFund.currentBalance < scenario.emergencyFund.targetAmount
    ? scenario.emergencyFund.monthlyContribution
    : 0);

  // Current balances
  const currentRetirementBalance = scenario.retirementAccounts.reduce(
    (total, acc) => total + acc.currentBalance,
    0
  );

  const currentTaxableBalance = scenario.taxableInvestments.reduce(
    (total, inv) => total + inv.currentBalance,
    0
  );

  const currentSavingsBalance =
    scenario.savingsAccounts.reduce((total, acc) => total + acc.currentBalance, 0) +
    scenario.emergencyFund.currentBalance;

  // Calculate projections
  const projectionData = useMemo(() => {
    const data: ProjectionData[] = [];

    let retirementBalance = currentRetirementBalance;
    let taxableBalance = currentTaxableBalance;
    let savingsBalance = currentSavingsBalance;

    const monthlyRetirementRate = returnRates.retirement / 100 / 12;
    const monthlyTaxableRate = returnRates.taxable / 100 / 12;
    const monthlySavingsRate = returnRates.savings / 100 / 12;
    const monthlyInflationRate = inflationRate / 100 / 12;

    for (let year = 0; year <= yearsToProject; year++) {
      const inflationFactor = showInflationAdjusted
        ? Math.pow(1 - inflationRate / 100, year)
        : 1;

      data.push({
        year,
        age: currentAge ? currentAge + year : undefined,
        retirement: retirementBalance * inflationFactor,
        taxable: taxableBalance * inflationFactor,
        savings: savingsBalance * inflationFactor,
        total: (retirementBalance + taxableBalance + savingsBalance) * inflationFactor,
      });

      // Compound monthly for the next year
      for (let month = 0; month < 12; month++) {
        // Retirement: contributions + growth
        retirementBalance = retirementBalance * (1 + monthlyRetirementRate) + totalRetirementMonthly;

        // Taxable: contributions + growth
        taxableBalance = taxableBalance * (1 + monthlyTaxableRate) + taxableMonthly;

        // Savings: contributions + growth
        savingsBalance = savingsBalance * (1 + monthlySavingsRate) + savingsMonthly;
      }
    }

    return data;
  }, [
    yearsToProject,
    currentAge,
    returnRates,
    inflationRate,
    showInflationAdjusted,
    currentRetirementBalance,
    currentTaxableBalance,
    currentSavingsBalance,
    totalRetirementMonthly,
    taxableMonthly,
    savingsMonthly,
  ]);

  const finalProjection = projectionData[projectionData.length - 1];

  // Calculate when retirement goal would be met
  const retirementGoal = annualGross * 25; // 25x annual income rule of thumb
  const yearToRetirementGoal = projectionData.findIndex(d => d.total >= retirementGoal);

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Investment Forecasting</h1>
        <p className="text-muted">Project your investment growth over time</p>
      </div>

      {/* Configuration Panel */}
      <div className="card mb-lg">
        <div className="card-header">
          <h3>Projection Settings</h3>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-4 gap-md">
            <div className="form-group">
              <label className="form-label">Years to Project</label>
              <input
                type="number"
                className="form-input"
                min="1"
                max="50"
                value={yearsToProject}
                onChange={e => setYearsToProject(Math.max(1, Math.min(50, parseInt(e.target.value) || 30)))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Current Age (optional)</label>
              <input
                type="number"
                className="form-input"
                placeholder="e.g., 30"
                value={currentAge ?? ''}
                onChange={e => setCurrentAge(e.target.value ? parseInt(e.target.value) : undefined)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Target Retirement Age</label>
              <input
                type="number"
                className="form-input"
                min="50"
                max="80"
                value={retirementAge}
                onChange={e => setRetirementAge(parseInt(e.target.value) || 65)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Inflation Rate (%)</label>
              <input
                type="number"
                className="form-input"
                step="0.1"
                min="0"
                max="10"
                value={inflationRate}
                onChange={e => setInflationRate(parseFloat(e.target.value) || 3)}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-md mt-md">
            <div className="form-group">
              <label className="form-label">Retirement Return Rate (%)</label>
              <input
                type="number"
                className="form-input"
                step="0.1"
                min="0"
                max="15"
                value={returnRates.retirement}
                onChange={e => setReturnRates({ ...returnRates, retirement: parseFloat(e.target.value) || 7 })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Taxable Return Rate (%)</label>
              <input
                type="number"
                className="form-input"
                step="0.1"
                min="0"
                max="15"
                value={returnRates.taxable}
                onChange={e => setReturnRates({ ...returnRates, taxable: parseFloat(e.target.value) || 6 })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Savings Return Rate (%)</label>
              <input
                type="number"
                className="form-input"
                step="0.1"
                min="0"
                max="10"
                value={returnRates.savings}
                onChange={e => setReturnRates({ ...returnRates, savings: parseFloat(e.target.value) || 4.5 })}
              />
            </div>
          </div>
          <div className="mt-md">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                type="checkbox"
                checked={showInflationAdjusted}
                onChange={e => setShowInflationAdjusted(e.target.checked)}
              />
              Show inflation-adjusted values (today's dollars)
            </label>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-md mb-lg">
        <div className="card">
          <div className="card-body">
            <div className="text-sm text-muted">Current Total</div>
            <div className="text-xl font-bold">
              {formatCurrency(currentRetirementBalance + currentTaxableBalance + currentSavingsBalance)}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <div className="text-sm text-muted">Monthly Contributions</div>
            <div className="text-xl font-bold">
              {formatCurrency(totalRetirementMonthly + taxableMonthly + savingsMonthly)}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <div className="text-sm text-muted">
              Projected Total ({yearsToProject} years)
              {showInflationAdjusted && <span className="badge badge-primary ml-sm">Inflation-adjusted</span>}
            </div>
            <div className="text-xl font-bold" style={{ color: 'var(--color-success)' }}>
              {formatCurrency(finalProjection?.total || 0)}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <div className="text-sm text-muted">25x Income Goal</div>
            <div className="text-xl font-bold">
              {formatCurrency(retirementGoal)}
            </div>
            {yearToRetirementGoal > 0 && (
              <div className="text-sm text-muted">
                Reached in ~{yearToRetirementGoal} years
                {currentAge && ` (age ${currentAge + yearToRetirementGoal})`}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Projection Chart */}
      <div className="card mb-lg">
        <div className="card-header">
          <h3>Projected Growth</h3>
        </div>
        <div className="card-body">
          <div style={{ width: '100%', height: 400 }}>
            <ResponsiveContainer>
              <LineChart data={projectionData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey={currentAge ? 'age' : 'year'}
                  label={{ value: currentAge ? 'Age' : 'Years', position: 'bottom' }}
                />
                <YAxis
                  tickFormatter={value => `$${(value / 1000000).toFixed(1)}M`}
                  label={{ value: 'Balance', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  labelFormatter={label => currentAge ? `Age ${label}` : `Year ${label}`}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="retirement"
                  name="Retirement"
                  stroke="#4f46e5"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="taxable"
                  name="Taxable"
                  stroke="#059669"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="savings"
                  name="Savings"
                  stroke="#d97706"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="total"
                  name="Total"
                  stroke="#1f2937"
                  strokeWidth={3}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Milestone Table */}
      <div className="card">
        <div className="card-header">
          <h3>Key Milestones</h3>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          <table className="table">
            <thead>
              <tr>
                <th>{currentAge ? 'Age' : 'Year'}</th>
                <th className="table-currency">Retirement</th>
                <th className="table-currency">Taxable</th>
                <th className="table-currency">Savings</th>
                <th className="table-currency">Total</th>
              </tr>
            </thead>
            <tbody>
              {[0, 5, 10, 15, 20, 25, 30].filter(y => y <= yearsToProject).map(year => {
                const row = projectionData[year];
                if (!row) return null;
                return (
                  <tr key={year}>
                    <td>{currentAge ? row.age : row.year}</td>
                    <td className="table-currency">{formatCurrency(row.retirement)}</td>
                    <td className="table-currency">{formatCurrency(row.taxable)}</td>
                    <td className="table-currency">{formatCurrency(row.savings)}</td>
                    <td className="table-currency" style={{ fontWeight: 600 }}>{formatCurrency(row.total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="alert alert-warning mt-lg">
        <strong>Disclaimer:</strong> These projections are for illustrative purposes only and assume constant returns,
        contributions, and inflation rates. Actual investment returns will vary. Past performance does not guarantee
        future results. This tool does not constitute financial advice.
      </div>
    </div>
  );
}
