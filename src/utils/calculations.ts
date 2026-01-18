import {
  Scenario,
  Frequency,
  MonthlyBreakdown,
  RetirementProjection,
  SpendingGroupData,
  SpendingGroup,
  Income,
  PreTaxDeduction,
  TaxSnapshot,
  FixedCost,
  RetirementAccount,
  TaxableInvestment,
  SavingsAccount,
  EmergencyFund,
  Debt,
} from '../types';

// ============================================
// FREQUENCY CONVERSION UTILITIES
// ============================================

/**
 * Converts an amount from one frequency to monthly
 */
export function toMonthly(amount: number, frequency: Frequency): number {
  switch (frequency) {
    case 'weekly':
      return amount * 52 / 12;
    case 'biweekly':
      return amount * 26 / 12;
    case 'semi-monthly':
      return amount * 2;
    case 'monthly':
      return amount;
    case 'annual':
      return amount / 12;
    default:
      return amount;
  }
}

/**
 * Converts an amount from one frequency to annual
 */
export function toAnnual(amount: number, frequency: Frequency): number {
  switch (frequency) {
    case 'weekly':
      return amount * 52;
    case 'biweekly':
      return amount * 26;
    case 'semi-monthly':
      return amount * 24;
    case 'monthly':
      return amount * 12;
    case 'annual':
      return amount;
    default:
      return amount;
  }
}

/**
 * Converts an amount from monthly to a target frequency
 */
export function fromMonthly(monthlyAmount: number, targetFrequency: Frequency): number {
  switch (targetFrequency) {
    case 'weekly':
      return monthlyAmount * 12 / 52;
    case 'biweekly':
      return monthlyAmount * 12 / 26;
    case 'semi-monthly':
      return monthlyAmount / 2;
    case 'monthly':
      return monthlyAmount;
    case 'annual':
      return monthlyAmount * 12;
    default:
      return monthlyAmount;
  }
}

/**
 * Gets the number of pay periods per year for a frequency
 */
export function getPayPeriodsPerYear(frequency: Frequency): number {
  switch (frequency) {
    case 'weekly':
      return 52;
    case 'biweekly':
      return 26;
    case 'semi-monthly':
      return 24;
    case 'monthly':
      return 12;
    case 'annual':
      return 1;
    default:
      return 12;
  }
}

// ============================================
// INCOME CALCULATIONS
// ============================================

/**
 * Calculate total monthly gross income from all income sources
 */
export function calculateMonthlyGrossIncome(incomes: Income[]): number {
  return incomes.reduce((total, income) => {
    let monthlyBase = toMonthly(income.grossAmount, income.frequency);

    // Add bonus if applicable (spread monthly)
    if (income.bonusAmount && income.bonusFrequency) {
      monthlyBase += toMonthly(income.bonusAmount, income.bonusFrequency);
    }

    return total + monthlyBase;
  }, 0);
}

/**
 * Calculate annual gross income
 */
export function calculateAnnualGrossIncome(incomes: Income[]): number {
  return incomes.reduce((total, income) => {
    let annual = toAnnual(income.grossAmount, income.frequency);

    if (income.bonusAmount && income.bonusFrequency) {
      annual += toAnnual(income.bonusAmount, income.bonusFrequency);
    }

    return total + annual;
  }, 0);
}

// ============================================
// PRE-TAX DEDUCTION CALCULATIONS
// ============================================

/**
 * Calculate total monthly pre-tax deductions
 */
export function calculateMonthlyPreTaxDeductions(
  deductions: PreTaxDeduction[],
  monthlyGrossIncome: number
): number {
  return deductions.reduce((total, deduction) => {
    let amount = deduction.amount;

    if (deduction.isPercentage) {
      // Calculate percentage of gross
      amount = (deduction.amount / 100) * monthlyGrossIncome;
    } else {
      // Convert to monthly if not already
      amount = toMonthly(deduction.amount, deduction.frequency);
    }

    return total + amount;
  }, 0);
}

// ============================================
// TAX CALCULATIONS
// ============================================

/**
 * Get the most recent (effective) tax snapshot
 */
export function getCurrentTaxSnapshot(taxes: TaxSnapshot[]): TaxSnapshot | null {
  if (taxes.length === 0) return null;

  const now = new Date().toISOString();
  const effectiveTaxes = taxes
    .filter(t => t.effectiveDate <= now)
    .sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate));

  return effectiveTaxes[0] || taxes[0];
}

/**
 * Calculate total monthly taxes
 */
export function calculateMonthlyTaxes(taxes: TaxSnapshot[]): number {
  const currentTax = getCurrentTaxSnapshot(taxes);
  if (!currentTax) return 0;

  const totalPerPeriod =
    currentTax.federalWithholding +
    currentTax.stateWithholding +
    currentTax.localWithholding +
    currentTax.socialSecurity +
    currentTax.medicare;

  return toMonthly(totalPerPeriod, currentTax.frequency);
}

// ============================================
// FIXED COSTS CALCULATIONS
// ============================================

/**
 * Calculate total monthly fixed costs
 */
export function calculateMonthlyFixedCosts(fixedCosts: FixedCost[]): number {
  return fixedCosts.reduce((total, cost) => total + cost.monthlyAmount, 0);
}

/**
 * Group fixed costs by category
 */
export function groupFixedCostsByCategory(fixedCosts: FixedCost[]): Map<string, FixedCost[]> {
  const grouped = new Map<string, FixedCost[]>();

  fixedCosts.forEach(cost => {
    const existing = grouped.get(cost.category) || [];
    grouped.set(cost.category, [...existing, cost]);
  });

  return grouped;
}

// ============================================
// INVESTMENT CALCULATIONS
// ============================================

/**
 * Calculate retirement projection for an account
 */
export function calculateRetirementProjection(
  account: RetirementAccount,
  annualGrossIncome: number
): RetirementProjection {
  // Calculate annual employee contribution
  const annualContribution = (account.contributionPercentage / 100) * annualGrossIncome;

  // Calculate employer match
  let employerMatch = 0;
  if (account.employerMatchPercentage && account.employerMatchLimit) {
    const matchableIncome = Math.min(
      annualGrossIncome * (account.employerMatchLimit / 100),
      annualGrossIncome
    );
    employerMatch = (account.employerMatchPercentage / 100) * matchableIncome;
  }

  const totalAnnual = annualContribution + employerMatch;
  const percentOfLimit = (annualContribution / account.annualLimit) * 100;
  const isOverLimit = annualContribution > account.annualLimit;

  // Auto-adjust to hit target percentage of limit
  let adjustedContribution: number | undefined;
  if (account.targetPercentOfLimit > 0) {
    const targetAmount = (account.targetPercentOfLimit / 100) * account.annualLimit;
    if (Math.abs(annualContribution - targetAmount) > 1) {
      adjustedContribution = targetAmount;
    }
  }

  return {
    accountId: account.id,
    accountName: account.name,
    annualContribution,
    employerMatch,
    totalAnnual,
    percentOfLimit,
    limit: account.annualLimit,
    isOverLimit,
    adjustedContribution,
  };
}

/**
 * Calculate monthly pre-tax retirement contributions (for investments display)
 */
export function calculateMonthlyPreTaxRetirement(
  deductions: PreTaxDeduction[],
  monthlyGrossIncome: number
): number {
  return deductions
    .filter(d => d.category === 'retirement')
    .reduce((total, deduction) => {
      let amount = deduction.amount;
      if (deduction.isPercentage) {
        amount = (deduction.amount / 100) * monthlyGrossIncome;
      } else {
        amount = toMonthly(deduction.amount, deduction.frequency);
      }
      return total + amount;
    }, 0);
}

/**
 * Calculate POST-TAX monthly investment contributions only
 * Does NOT include pre-tax retirement deductions (those come out of gross)
 * Includes: retirement accounts + taxable investments
 */
export function calculateMonthlyPostTaxInvestments(
  retirementAccounts: RetirementAccount[],
  taxableInvestments: TaxableInvestment[],
  annualGrossIncome: number
): number {
  // Retirement accounts contributions (converted to monthly)
  const retirementMonthly = retirementAccounts.reduce((total, account) => {
    const projection = calculateRetirementProjection(account, annualGrossIncome);
    return total + projection.annualContribution / 12;
  }, 0);

  // Taxable investment contributions
  const taxableMonthly = taxableInvestments.reduce(
    (total, inv) => total + inv.monthlyContribution,
    0
  );

  return retirementMonthly + taxableMonthly;
}

/**
 * Calculate TOTAL monthly investment contributions (pre-tax + post-tax)
 * Used for gross income view
 */
export function calculateMonthlyInvestments(
  retirementAccounts: RetirementAccount[],
  taxableInvestments: TaxableInvestment[],
  annualGrossIncome: number,
  preTaxDeductions: PreTaxDeduction[] = [],
  monthlyGrossIncome: number = 0
): number {
  // Pre-tax retirement contributions (401k, etc. from deductions)
  const preTaxRetirementMonthly = calculateMonthlyPreTaxRetirement(
    preTaxDeductions,
    monthlyGrossIncome
  );

  // Post-tax investments
  const postTaxInvestments = calculateMonthlyPostTaxInvestments(
    retirementAccounts,
    taxableInvestments,
    annualGrossIncome
  );

  return preTaxRetirementMonthly + postTaxInvestments;
}

// ============================================
// SAVINGS CALCULATIONS
// ============================================

/**
 * Calculate effective emergency fund contribution (with redirect logic)
 */
export function calculateEmergencyFundContribution(
  emergencyFund: EmergencyFund
): { contribution: number; redirectAmount: number } {
  const { targetAmount, currentBalance, monthlyContribution, redirectWhenTargetMet } = emergencyFund;

  if (currentBalance >= targetAmount && redirectWhenTargetMet) {
    return {
      contribution: 0,
      redirectAmount: monthlyContribution,
    };
  }

  // If not at target, contribute normally
  return {
    contribution: monthlyContribution,
    redirectAmount: 0,
  };
}

/**
 * Calculate total monthly savings
 */
export function calculateMonthlySavings(
  savingsAccounts: SavingsAccount[],
  emergencyFund: EmergencyFund
): number {
  const accountsSavings = savingsAccounts.reduce(
    (total, account) => total + account.monthlyContribution,
    0
  );

  const efContribution = calculateEmergencyFundContribution(emergencyFund);

  return accountsSavings + efContribution.contribution;
}

// ============================================
// DEBT CALCULATIONS
// ============================================

/**
 * Calculate total monthly debt payments
 */
export function calculateMonthlyDebtPayments(debts: Debt[]): number {
  return debts.reduce((total, debt) => total + debt.monthlyPayment, 0);
}

/**
 * Calculate total debt balance
 */
export function calculateTotalDebtBalance(debts: Debt[]): number {
  return debts.reduce((total, debt) => total + debt.currentBalance, 0);
}

// ============================================
// MAIN BREAKDOWN CALCULATION
// ============================================

export type BreakdownViewMode = 'take-home' | 'gross';

/**
 * Calculate the complete monthly breakdown for a scenario
 * @param scenario The scenario to calculate
 * @param viewMode 'take-home' for post-tax view, 'gross' for total income view
 */
export function calculateMonthlyBreakdown(
  scenario: Scenario,
  viewMode: BreakdownViewMode = 'take-home'
): MonthlyBreakdown {
  // Calculate core values
  const grossIncome = calculateMonthlyGrossIncome(scenario.income);
  const annualGross = calculateAnnualGrossIncome(scenario.income);
  const preTaxDeductionsTotal = calculateMonthlyPreTaxDeductions(
    scenario.preTaxDeductions,
    grossIncome
  );
  const taxesTotal = calculateMonthlyTaxes(scenario.taxes);

  // Take-home = Gross - Pre-tax deductions - Taxes
  const takeHomePay = grossIncome - preTaxDeductionsTotal - taxesTotal;

  // Calculate spending group totals
  const fixedCostsTotal = calculateMonthlyFixedCosts(scenario.fixedCosts);
  const savingsTotal = calculateMonthlySavings(
    scenario.savingsAccounts,
    scenario.emergencyFund
  );

  // Pre-tax retirement (401k, etc.)
  const preTaxRetirementTotal = calculateMonthlyPreTaxRetirement(
    scenario.preTaxDeductions,
    grossIncome
  );

  // Post-tax investments only (retirement accounts + taxable)
  const postTaxInvestmentsTotal = calculateMonthlyPostTaxInvestments(
    scenario.retirementAccounts,
    scenario.taxableInvestments,
    annualGross
  );

  // Total investments (for gross view)
  const totalInvestments = preTaxRetirementTotal + postTaxInvestmentsTotal;

  let investmentsTotal: number;
  let baseForCalculations: number;
  let guiltFreeTotal: number;

  if (viewMode === 'gross') {
    // GROSS VIEW: Show everything as a portion of gross income
    // Investments include both pre-tax and post-tax
    investmentsTotal = totalInvestments;
    baseForCalculations = grossIncome;
    // Guilt-free = Gross - Taxes - PreTax Deductions - Fixed - PostTax Investments - Savings
    guiltFreeTotal = grossIncome - taxesTotal - preTaxDeductionsTotal - fixedCostsTotal - postTaxInvestmentsTotal - savingsTotal;
  } else {
    // TAKE-HOME VIEW: Show only what comes out of take-home pay
    // Pre-tax retirement is NOT included in investments (already deducted from gross)
    investmentsTotal = postTaxInvestmentsTotal;
    baseForCalculations = takeHomePay;
    // Guilt-free = Take-home - Fixed - PostTax Investments - Savings
    guiltFreeTotal = takeHomePay - fixedCostsTotal - postTaxInvestmentsTotal - savingsTotal;
  }

  // Calculate percentages based on view mode
  const calcPercent = (amount: number) =>
    baseForCalculations > 0 ? (amount / baseForCalculations) * 100 : 0;

  // Calculate remainder
  const remainder = Math.max(0, guiltFreeTotal);

  return {
    grossIncome,
    preTaxDeductionsTotal,
    taxesTotal,
    takeHomePay,
    fixedCostsTotal,
    investmentsTotal,
    savingsTotal,
    guiltFreeTotal: Math.max(0, guiltFreeTotal),
    fixedCostsPercent: calcPercent(fixedCostsTotal),
    investmentsPercent: calcPercent(investmentsTotal),
    savingsPercent: calcPercent(savingsTotal),
    guiltFreePercent: calcPercent(Math.max(0, guiltFreeTotal)),
    remainder,
    remainderPercent: calcPercent(remainder),
    // Additional fields for gross view
    preTaxRetirementTotal,
    postTaxInvestmentsTotal,
    totalInvestments,
  };
}

// ============================================
// SPENDING GROUP DATA FOR CHARTS
// ============================================

/**
 * Get spending group data for pie chart visualization
 * @param scenario The scenario to calculate
 * @param viewMode 'take-home' for post-tax view, 'gross' for total income view
 */
export function getSpendingGroupData(
  scenario: Scenario,
  viewMode: BreakdownViewMode = 'take-home'
): SpendingGroupData[] {
  const breakdown = calculateMonthlyBreakdown(scenario, viewMode);
  const annualGross = calculateAnnualGrossIncome(scenario.income);
  const monthlyGross = calculateMonthlyGrossIncome(scenario.income);

  // Fixed Costs
  const fixedCostsItems = scenario.fixedCosts.map(cost => ({
    name: cost.name,
    amount: cost.monthlyAmount,
    category: cost.category,
  }));

  // Pre-tax retirement contributions (401k, etc.)
  const preTaxRetirementItems = scenario.preTaxDeductions
    .filter(d => d.category === 'retirement')
    .map(deduction => {
      let amount = deduction.amount;
      if (deduction.isPercentage) {
        amount = (deduction.amount / 100) * monthlyGross;
      } else {
        amount = toMonthly(deduction.amount, deduction.frequency);
      }
      return {
        name: deduction.name,
        amount,
        category: 'Pre-Tax Retirement',
      };
    });

  // Post-tax investments (retirement accounts + taxable)
  const postTaxInvestmentItems = [
    ...scenario.retirementAccounts.map(account => {
      const projection = calculateRetirementProjection(account, annualGross);
      return {
        name: account.name,
        amount: projection.annualContribution / 12,
        category: 'Retirement',
      };
    }),
    ...scenario.taxableInvestments.map(inv => ({
      name: inv.name,
      amount: inv.monthlyContribution,
      category: 'Taxable',
    })),
  ];

  // For gross view, include pre-tax retirement in investments
  // For take-home view, only include post-tax investments
  const investmentItems = viewMode === 'gross'
    ? [...preTaxRetirementItems, ...postTaxInvestmentItems]
    : postTaxInvestmentItems;

  // Savings
  const savingsItems = [
    ...scenario.savingsAccounts.map(account => ({
      name: account.name,
      amount: account.monthlyContribution,
      category: 'Savings',
    })),
    {
      name: 'Emergency Fund',
      amount: calculateEmergencyFundContribution(scenario.emergencyFund).contribution,
      category: 'Emergency',
    },
  ].filter(item => item.amount > 0);

  // Build base spending groups
  const groups: SpendingGroupData[] = [
    {
      group: 'fixed-costs',
      label: 'Fixed Costs',
      total: breakdown.fixedCostsTotal,
      percentage: breakdown.fixedCostsPercent,
      items: fixedCostsItems,
    },
    {
      group: 'investments',
      label: 'Long-Term Investments',
      total: breakdown.investmentsTotal,
      percentage: breakdown.investmentsPercent,
      items: investmentItems,
    },
    {
      group: 'savings',
      label: 'Savings Goals',
      total: breakdown.savingsTotal,
      percentage: breakdown.savingsPercent,
      items: savingsItems,
    },
    {
      group: 'guilt-free',
      label: 'Guilt-Free Spending',
      total: breakdown.guiltFreeTotal,
      percentage: breakdown.guiltFreePercent,
      items: [], // User-discretionary spending
    },
  ];

  return groups;
}

// ============================================
// FORMATTING UTILITIES
// ============================================

/**
 * Format currency for display
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Format percentage for display
 */
export function formatPercent(percent: number, decimals: number = 1): string {
  return `${percent.toFixed(decimals)}%`;
}

/**
 * Calculate per-paycheck amount from monthly
 */
export function calculatePerPaycheck(
  monthlyAmount: number,
  payFrequency: Frequency
): number {
  return fromMonthly(monthlyAmount, payFrequency);
}
