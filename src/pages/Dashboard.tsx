import { useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { useAppStore } from '../store';
import {
  calculateMonthlyBreakdown,
  getSpendingGroupData,
  formatCurrency,
  formatPercent,
  calculateAnnualGrossIncome,
  calculateMonthlyGrossIncome,
  calculateRetirementProjection,
  toMonthly,
  BreakdownViewMode,
} from '../utils/calculations';
import { generateWarnings } from '../utils/validation';
import { SpendingGroup } from '../types';

const SPENDING_GROUP_COLORS: Record<SpendingGroup, string> = {
  'fixed-costs': '#ef4444',
  'investments': '#3b82f6',
  'savings': '#22c55e',
  'guilt-free': '#a855f7',
};

const SPENDING_GROUP_LABELS: Record<SpendingGroup, string> = {
  'fixed-costs': 'Fixed Costs',
  'investments': 'Long-Term Investments',
  'savings': 'Savings Goals',
  'guilt-free': 'Guilt-Free Spending',
};

export default function Dashboard() {
  const { getActiveScenario } = useAppStore();
  const scenario = getActiveScenario();
  const [expandedGroup, setExpandedGroup] = useState<SpendingGroup | null>(null);
  const [viewMode, setViewMode] = useState<BreakdownViewMode>('take-home');

  if (!scenario) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📊</div>
        <h2 className="empty-state-title">No Scenario Selected</h2>
        <p className="empty-state-description">Please select or create a scenario to view your dashboard.</p>
      </div>
    );
  }

  const breakdown = calculateMonthlyBreakdown(scenario, viewMode);
  const spendingData = getSpendingGroupData(scenario, viewMode);
  const warnings = generateWarnings(scenario);
  const annualGross = calculateAnnualGrossIncome(scenario.income);
  const monthlyGross = calculateMonthlyGrossIncome(scenario.income);

  // Base amount for percentage calculations depends on view mode
  const baseAmount = viewMode === 'gross' ? breakdown.grossIncome : breakdown.takeHomePay;
  const baseLabel = viewMode === 'gross' ? 'gross income' : 'take-home';

  // Pre-tax retirement contributions for display
  const preTaxRetirementDeductions = scenario.preTaxDeductions.filter(d => d.category === 'retirement');

  // Pie chart data
  const pieData = spendingData
    .filter(d => d.total > 0)
    .map(d => ({
      name: d.label,
      value: d.total,
      percentage: d.percentage,
      group: d.group,
    }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="card p-md" style={{ boxShadow: 'var(--shadow-lg)' }}>
          <p className="font-semibold">{data.name}</p>
          <p className="font-mono">{formatCurrency(data.value)}/mo</p>
          <p className="text-sm text-muted">{formatPercent(data.percentage)} of {baseLabel}</p>
        </div>
      );
    }
    return null;
  };

  const toggleGroup = (group: SpendingGroup) => {
    setExpandedGroup(expandedGroup === group ? null : group);
  };

  return (
    <div>
      <header className="mb-xl flex items-center justify-between">
        <div>
          <h1>Monthly Breakdown</h1>
          <p className="text-muted">{scenario.name}</p>
        </div>
        <div className="flex items-center gap-sm">
          <span className="text-sm text-muted mr-sm">View:</span>
          <div className="btn-group">
            <button
              className={`btn btn-sm ${viewMode === 'take-home' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setViewMode('take-home')}
            >
              Take-Home
            </button>
            <button
              className={`btn btn-sm ${viewMode === 'gross' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setViewMode('gross')}
            >
              Gross Income
            </button>
          </div>
        </div>
      </header>

      {/* Warnings */}
      {warnings.warnings.length > 0 && (
        <div className="mb-lg">
          {warnings.warnings.map((warning, index) => (
            <div key={index} className="alert alert-warning mb-sm">
              ⚠️ {warning.message}
            </div>
          ))}
        </div>
      )}

      {/* Summary Stats */}
      {viewMode === 'take-home' ? (
        <div className="grid grid-cols-4 gap-md mb-xl">
          <div className="card stat-card">
            <div className="stat-label">Monthly Gross</div>
            <div className="stat-value font-mono">{formatCurrency(breakdown.grossIncome)}</div>
          </div>
          <div className="card stat-card">
            <div className="stat-label">Pre-Tax Deductions</div>
            <div className="stat-value font-mono text-muted">-{formatCurrency(breakdown.preTaxDeductionsTotal)}</div>
          </div>
          <div className="card stat-card">
            <div className="stat-label">Taxes</div>
            <div className="stat-value font-mono text-muted">-{formatCurrency(breakdown.taxesTotal)}</div>
          </div>
          <div className="card stat-card">
            <div className="stat-label">Take-Home Pay</div>
            <div className="stat-value font-mono" style={{ color: 'var(--color-success)' }}>
              {formatCurrency(breakdown.takeHomePay)}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-md mb-xl">
          <div className="card stat-card">
            <div className="stat-label">Monthly Gross Income</div>
            <div className="stat-value font-mono" style={{ color: 'var(--color-success)' }}>
              {formatCurrency(breakdown.grossIncome)}
            </div>
          </div>
          <div className="card stat-card">
            <div className="stat-label">Taxes</div>
            <div className="stat-value font-mono text-muted">
              {formatCurrency(breakdown.taxesTotal)}
              <span className="text-sm ml-sm">({formatPercent((breakdown.taxesTotal / breakdown.grossIncome) * 100)})</span>
            </div>
          </div>
          <div className="card stat-card">
            <div className="stat-label">Pre-Tax Retirement</div>
            <div className="stat-value font-mono text-muted">
              {formatCurrency(breakdown.preTaxRetirementTotal)}
              <span className="text-sm ml-sm">({formatPercent((breakdown.preTaxRetirementTotal / breakdown.grossIncome) * 100)})</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Content: Chart + Groups */}
      <div className="grid grid-cols-2 gap-xl">
        {/* Pie Chart */}
        <div className="card">
          <div className="card-header">
            <h2>Spending Distribution</h2>
          </div>
          <div className="card-body">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={350}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={120}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, percentage }) => `${percentage.toFixed(1)}%`}
                    labelLine={true}
                  >
                    {pieData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={SPENDING_GROUP_COLORS[entry.group]}
                        stroke="white"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    verticalAlign="bottom"
                    height={36}
                    formatter={(value) => <span style={{ color: 'var(--color-gray-700)' }}>{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state">
                <p>No spending data to display. Add some costs or contributions.</p>
              </div>
            )}
          </div>
        </div>

        {/* Spending Groups Summary */}
        <div className="card">
          <div className="card-header">
            <h2>Spending Groups</h2>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {spendingData.map(group => (
              <div key={group.group}>
                <button
                  className={`collapsible-header ${expandedGroup === group.group ? 'open' : ''}`}
                  onClick={() => toggleGroup(group.group)}
                  style={{
                    borderRadius: 0,
                    borderLeft: 'none',
                    borderRight: 'none',
                    borderTop: 'none',
                  }}
                >
                  <div className="flex items-center gap-md">
                    <div
                      style={{
                        width: '12px',
                        height: '12px',
                        borderRadius: '50%',
                        backgroundColor: SPENDING_GROUP_COLORS[group.group],
                      }}
                    />
                    <span className="font-medium">{group.label}</span>
                  </div>
                  <div className="flex items-center gap-lg">
                    <span className="font-mono">{formatCurrency(group.total)}</span>
                    <span className="badge badge-primary">{formatPercent(group.percentage)}</span>
                    <span>{expandedGroup === group.group ? '▼' : '▶'}</span>
                  </div>
                </button>
                {expandedGroup === group.group && group.items.length > 0 && (
                  <div style={{ padding: 'var(--spacing-md) var(--spacing-lg)', backgroundColor: 'white', borderBottom: '1px solid var(--color-gray-200)' }}>
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Item</th>
                          <th>Category</th>
                          <th className="table-currency">Monthly</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.items.map((item, index) => (
                          <tr key={index}>
                            <td>{item.name}</td>
                            <td className="text-muted">{item.category || '-'}</td>
                            <td className="table-currency">{formatCurrency(item.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Detailed Tables */}
      <div className="mt-xl">
        <h2 className="mb-lg">Detailed Breakdown</h2>

        <div className="grid grid-cols-2 gap-lg">
          {/* Fixed Costs Table */}
          <div className="card">
            <div className="card-header flex items-center gap-md">
              <div
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  backgroundColor: SPENDING_GROUP_COLORS['fixed-costs'],
                }}
              />
              <h3>Fixed Costs</h3>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {scenario.fixedCosts.length > 0 ? (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Expense</th>
                      <th>Category</th>
                      <th className="table-currency">Monthly</th>
                      <th className="table-currency">Annual</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scenario.fixedCosts.map(cost => (
                      <tr key={cost.id}>
                        <td>{cost.name}</td>
                        <td className="text-muted">{cost.category}</td>
                        <td className="table-currency">{formatCurrency(cost.monthlyAmount)}</td>
                        <td className="table-currency text-muted">{formatCurrency(cost.monthlyAmount * 12)}</td>
                      </tr>
                    ))}
                    <tr style={{ fontWeight: 600, backgroundColor: 'var(--color-gray-50)' }}>
                      <td colSpan={2}>Total Fixed Costs</td>
                      <td className="table-currency">{formatCurrency(breakdown.fixedCostsTotal)}</td>
                      <td className="table-currency text-muted">{formatCurrency(breakdown.fixedCostsTotal * 12)}</td>
                    </tr>
                  </tbody>
                </table>
              ) : (
                <div className="empty-state">
                  <p>No fixed costs added yet.</p>
                </div>
              )}
            </div>
          </div>

          {/* Long-Term Investments Table */}
          <div className="card">
            <div className="card-header flex items-center gap-md">
              <div
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  backgroundColor: SPENDING_GROUP_COLORS['investments'],
                }}
              />
              <h3>Long-Term Investments</h3>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {(viewMode === 'gross' ? preTaxRetirementDeductions.length > 0 : false) || scenario.retirementAccounts.length > 0 || scenario.taxableInvestments.length > 0 ? (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Account</th>
                      <th>Type</th>
                      <th className="table-currency">Monthly</th>
                      <th className="table-currency">Annual</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Pre-tax retirement deductions (401k, etc.) - only shown in gross view */}
                    {viewMode === 'gross' && preTaxRetirementDeductions.map(deduction => {
                      const monthlyAmount = deduction.isPercentage
                        ? (deduction.amount / 100) * monthlyGross
                        : toMonthly(deduction.amount, deduction.frequency);
                      return (
                        <tr key={deduction.id}>
                          <td>
                            {deduction.name}
                            <span className="badge badge-primary" style={{ marginLeft: '0.5rem' }}>Pre-Tax</span>
                          </td>
                          <td className="text-muted">
                            {deduction.isPercentage ? `${deduction.amount}% of gross` : 'Fixed'}
                          </td>
                          <td className="table-currency">{formatCurrency(monthlyAmount)}</td>
                          <td className="table-currency text-muted">{formatCurrency(monthlyAmount * 12)}</td>
                        </tr>
                      );
                    })}
                    {scenario.retirementAccounts.map(account => {
                      const projection = calculateRetirementProjection(account, annualGross);
                      return (
                        <tr key={account.id}>
                          <td>
                            {account.name}
                            {projection.percentOfLimit > account.targetPercentOfLimit && (
                              <span className="badge badge-warning ml-sm" style={{ marginLeft: '0.5rem' }}>
                                ⚠️ {formatPercent(projection.percentOfLimit)} of limit
                              </span>
                            )}
                          </td>
                          <td className="text-muted">{account.accountType.toUpperCase()}</td>
                          <td className="table-currency">{formatCurrency(projection.annualContribution / 12)}</td>
                          <td className="table-currency text-muted">{formatCurrency(projection.annualContribution)}</td>
                        </tr>
                      );
                    })}
                    {scenario.taxableInvestments.map(inv => (
                      <tr key={inv.id}>
                        <td>{inv.name}</td>
                        <td className="text-muted">Taxable</td>
                        <td className="table-currency">{formatCurrency(inv.monthlyContribution)}</td>
                        <td className="table-currency text-muted">{formatCurrency(inv.monthlyContribution * 12)}</td>
                      </tr>
                    ))}
                    <tr style={{ fontWeight: 600, backgroundColor: 'var(--color-gray-50)' }}>
                      <td colSpan={2}>Total Investments</td>
                      <td className="table-currency">{formatCurrency(breakdown.investmentsTotal)}</td>
                      <td className="table-currency text-muted">{formatCurrency(breakdown.investmentsTotal * 12)}</td>
                    </tr>
                  </tbody>
                </table>
              ) : (
                <div className="empty-state">
                  <p>No investment accounts added yet.</p>
                </div>
              )}
            </div>
          </div>

          {/* Savings Goals Table */}
          <div className="card">
            <div className="card-header flex items-center gap-md">
              <div
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  backgroundColor: SPENDING_GROUP_COLORS['savings'],
                }}
              />
              <h3>Savings Goals</h3>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {scenario.savingsAccounts.length > 0 || scenario.emergencyFund.monthlyContribution > 0 ? (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Account</th>
                      <th>Type</th>
                      <th className="table-currency">Monthly</th>
                      <th className="table-currency">Annual</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scenario.emergencyFund.monthlyContribution > 0 && (
                      <tr>
                        <td>
                          Emergency Fund
                          {warnings.emergencyFundBelowTarget && (
                            <span className="badge badge-warning" style={{ marginLeft: '0.5rem' }}>
                              Below Target
                            </span>
                          )}
                        </td>
                        <td className="text-muted">Emergency</td>
                        <td className="table-currency">{formatCurrency(scenario.emergencyFund.monthlyContribution)}</td>
                        <td className="table-currency text-muted">{formatCurrency(scenario.emergencyFund.monthlyContribution * 12)}</td>
                      </tr>
                    )}
                    {scenario.savingsAccounts.map(account => (
                      <tr key={account.id}>
                        <td>{account.name}</td>
                        <td className="text-muted">{account.accountType.toUpperCase()}</td>
                        <td className="table-currency">{formatCurrency(account.monthlyContribution)}</td>
                        <td className="table-currency text-muted">{formatCurrency(account.monthlyContribution * 12)}</td>
                      </tr>
                    ))}
                    <tr style={{ fontWeight: 600, backgroundColor: 'var(--color-gray-50)' }}>
                      <td colSpan={2}>Total Savings</td>
                      <td className="table-currency">{formatCurrency(breakdown.savingsTotal)}</td>
                      <td className="table-currency text-muted">{formatCurrency(breakdown.savingsTotal * 12)}</td>
                    </tr>
                  </tbody>
                </table>
              ) : (
                <div className="empty-state">
                  <p>No savings accounts added yet.</p>
                </div>
              )}
            </div>
          </div>

          {/* Guilt-Free Spending */}
          <div className="card">
            <div className="card-header flex items-center gap-md">
              <div
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  backgroundColor: SPENDING_GROUP_COLORS['guilt-free'],
                }}
              />
              <h3>Guilt-Free Spending</h3>
            </div>
            <div className="card-body">
              <div className="stat-card" style={{ textAlign: 'center' }}>
                <div className="stat-label">Available for Discretionary Spending</div>
                <div className="stat-value" style={{ fontSize: '2rem', color: 'var(--color-guilt-free)' }}>
                  {formatCurrency(breakdown.guiltFreeTotal)}
                </div>
                <p className="text-muted mt-md">
                  {formatPercent(breakdown.guiltFreePercent)} of your {baseLabel}
                </p>
                <p className="text-sm text-muted mt-sm">
                  Annual: {formatCurrency(breakdown.guiltFreeTotal * 12)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
