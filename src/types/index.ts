// ============================================
// CORE TYPES - Income Distribution Planner
// ============================================

// Frequency types for income, deductions, etc.
export type Frequency = 'weekly' | 'biweekly' | 'semi-monthly' | 'monthly' | 'annual';

// Funding rule types for allocation buckets
export type FundingRule = 'fixed' | 'percentage' | 'remainder';

// Account types
export type AccountType = 'retirement' | 'savings' | 'emergency' | 'taxable-brokerage' | 'checking' | 'debt';

// Debt repayment strategies
export type DebtStrategy = 'avalanche' | 'snowball' | 'minimum-only';

// ============================================
// INCOME
// ============================================

export interface Income {
  id: string;
  name: string;
  grossAmount: number;
  frequency: Frequency;
  bonusAmount?: number; // Optional annual bonus
  bonusFrequency?: Frequency;
}

// ============================================
// PRE-TAX DEDUCTIONS
// ============================================

export interface PreTaxDeduction {
  id: string;
  name: string;
  amount: number;
  isPercentage: boolean; // If true, amount is a percentage of gross
  frequency: Frequency;
  category: 'retirement' | 'health' | 'hsa' | 'fsa' | 'other';
}

// ============================================
// TAXES
// ============================================

export interface TaxSnapshot {
  id: string;
  effectiveDate: string; // ISO date string
  federalWithholding: number;
  stateWithholding: number;
  localWithholding: number;
  socialSecurity: number;
  medicare: number;
  frequency: Frequency; // per paycheck or monthly
}

// ============================================
// ALLOCATION BUCKETS
// ============================================

export type SpendingGroup = 'fixed-costs' | 'investments' | 'savings' | 'guilt-free';

export interface AllocationBucket {
  id: string;
  name: string;
  group: SpendingGroup;
  fundingRule: FundingRule;
  amount: number; // Fixed $ or percentage (0-100)
  priority: number; // Lower = higher priority in funding sequence
  isEnabled: boolean;
}

// ============================================
// FIXED COSTS
// ============================================

export interface FixedCost {
  id: string;
  name: string;
  category: string; // e.g., 'Housing', 'Utilities', 'Insurance', 'Subscriptions'
  monthlyAmount: number;
  isRequired: boolean;
  notes?: string;
}

// ============================================
// INVESTMENTS
// ============================================

export interface RetirementAccount {
  id: string;
  name: string;
  accountType: '401k' | '403b' | 'roth-401k' | 'traditional-ira' | 'roth-ira' | 'hsa' | 'other';
  contributionPercentage: number; // % of gross salary
  employerMatchPercentage?: number; // % matched
  employerMatchLimit?: number; // Max % of salary matched
  annualLimit: number; // IRS limit for the year
  targetPercentOfLimit: number; // e.g., 99 for 99%
  currentBalance: number;
  notes?: string;
}

export interface TaxableInvestment {
  id: string;
  name: string;
  monthlyContribution: number;
  currentBalance: number;
  accountProvider?: string;
  notes?: string;
}

// ============================================
// SAVINGS
// ============================================

export interface SavingsAccount {
  id: string;
  name: string;
  accountType: 'hysa' | 'money-market' | 'cd' | 'other';
  monthlyContribution: number;
  currentBalance: number;
  apy?: number;
  minimumBalance?: number;
  notes?: string;
}

export interface EmergencyFund {
  targetAmount: number;
  currentBalance: number;
  monthlyContribution: number;
  redirectWhenTargetMet: boolean;
  redirectToAccountId?: string; // Where to redirect funds after target met
}

// ============================================
// DEBT
// ============================================

export interface Debt {
  id: string;
  name: string;
  type: 'credit-card' | 'student-loan' | 'auto-loan' | 'mortgage' | 'personal-loan' | 'other';
  principal: number;
  currentBalance: number;
  apr: number;
  minimumPayment: number;
  monthlyPayment: number; // Actual payment (may be more than minimum)
  dueDate?: number; // Day of month
  notes?: string;
}

// ============================================
// CREDIT CARDS
// ============================================

export interface CreditCard {
  id: string;
  name: string;
  creditLimit: number;
  currentBalance: number;
  apr: number;
  minimumPayment: number;
  annualFee: number;
  rewardsType?: string;
  rewardsRate?: string;
  utilizationTarget: number; // Target % utilization (e.g., 30)
  dueDate?: number;
  notes?: string;
}

// ============================================
// BANK ACCOUNTS
// ============================================

export interface BankAccount {
  id: string;
  name: string;
  bankName: string;
  accountType: 'checking' | 'savings' | 'money-market' | 'cd';
  apy: number;
  minimumBalance?: number;
  currentBalance: number;
  isOpen: boolean;
  notes?: string;
}

// ============================================
// SCENARIO & PLAN
// ============================================

export interface Scenario {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;

  // Input data
  income: Income[];
  preTaxDeductions: PreTaxDeduction[];
  taxes: TaxSnapshot[];
  allocationBuckets: AllocationBucket[];
  fixedCosts: FixedCost[];
  retirementAccounts: RetirementAccount[];
  taxableInvestments: TaxableInvestment[];
  savingsAccounts: SavingsAccount[];
  emergencyFund: EmergencyFund;
  debts: Debt[];
  creditCards: CreditCard[];
  bankAccounts: BankAccount[];

  // Configuration
  allocationOrder: SpendingGroup[]; // Order for funding sequence
  retirementLimitYear: number; // e.g., 2024, 2025
}

// ============================================
// CHANGELOG
// ============================================

export interface ChangelogEntry {
  id: string;
  scenarioId: string;
  timestamp: string;
  changes: ChangelogDiff[];
  userNote?: string;
  snapshotId?: string; // Reference to full snapshot for rollback
}

export interface ChangelogDiff {
  field: string;
  category: string;
  oldValue: string | number | null;
  newValue: string | number | null;
  description: string; // Human-readable summary, e.g., "401(k) 10% → 12%"
}

export interface ScenarioSnapshot {
  id: string;
  scenarioId: string;
  timestamp: string;
  data: Scenario;
}

// ============================================
// DERIVED/CALCULATED VALUES
// ============================================

export interface MonthlyBreakdown {
  grossIncome: number;
  preTaxDeductionsTotal: number;
  taxesTotal: number;
  takeHomePay: number;

  // Spending groups
  fixedCostsTotal: number;
  investmentsTotal: number;
  savingsTotal: number;
  guiltFreeTotal: number;

  // Percentages
  fixedCostsPercent: number;
  investmentsPercent: number;
  savingsPercent: number;
  guiltFreePercent: number;

  // Remainder (unallocated)
  remainder: number;
  remainderPercent: number;

  // Investment breakdown for view mode support
  preTaxRetirementTotal: number;
  postTaxInvestmentsTotal: number;
  totalInvestments: number;
}

export interface RetirementProjection {
  accountId: string;
  accountName: string;
  annualContribution: number;
  employerMatch: number;
  totalAnnual: number;
  percentOfLimit: number;
  limit: number;
  isOverLimit: boolean;
  adjustedContribution?: number; // If auto-adjusted to hit target
}

export interface SpendingGroupData {
  group: SpendingGroup;
  label: string;
  total: number;
  percentage: number;
  items: {
    name: string;
    amount: number;
    category?: string;
  }[];
}

// ============================================
// VALIDATION & WARNINGS
// ============================================

export type ValidationSeverity = 'error' | 'warning';

export interface ValidationResult {
  isValid: boolean;
  field?: string;
  severity: ValidationSeverity;
  message: string;
}

export interface PlanWarnings {
  takeHomeBelowFixedCosts: boolean;
  emergencyFundBelowTarget: boolean;
  retirementOverLimit: boolean;
  largeUnallocatedRemainder: boolean;
  warnings: ValidationResult[];
}

// ============================================
// APP STATE
// ============================================

export interface AppState {
  scenarios: Scenario[];
  activeScenarioId: string | null;
  changelog: ChangelogEntry[];
  snapshots: ScenarioSnapshot[];
}
