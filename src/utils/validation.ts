import {
  Scenario,
  ValidationResult,
  PlanWarnings,
  RetirementAccount,
} from '../types';
import {
  calculateMonthlyBreakdown,
  calculateRetirementProjection,
  calculateAnnualGrossIncome,
} from './calculations';

// ============================================
// FIELD VALIDATION
// ============================================

/**
 * Validate that a value is non-negative
 */
export function validateNonNegative(
  value: number,
  fieldName: string
): ValidationResult | null {
  if (value < 0) {
    return {
      isValid: false,
      field: fieldName,
      severity: 'error',
      message: `${fieldName} cannot be negative`,
    };
  }
  return null;
}

/**
 * Validate that a percentage is between 0 and 100
 */
export function validatePercentage(
  value: number,
  fieldName: string
): ValidationResult | null {
  if (value < 0 || value > 100) {
    return {
      isValid: false,
      field: fieldName,
      severity: 'error',
      message: `${fieldName} must be between 0 and 100`,
    };
  }
  return null;
}

/**
 * Validate required field has a value
 */
export function validateRequired(
  value: string | number | null | undefined,
  fieldName: string
): ValidationResult | null {
  if (value === null || value === undefined || value === '') {
    return {
      isValid: false,
      field: fieldName,
      severity: 'error',
      message: `${fieldName} is required`,
    };
  }
  return null;
}

// ============================================
// SCENARIO VALIDATION
// ============================================

/**
 * Validate a complete scenario for hard errors
 */
export function validateScenario(scenario: Scenario): ValidationResult[] {
  const errors: ValidationResult[] = [];

  // Validate income
  scenario.income.forEach((income, index) => {
    const grossError = validateNonNegative(income.grossAmount, `Income #${index + 1} gross amount`);
    if (grossError) errors.push(grossError);

    const requiredName = validateRequired(income.name, `Income #${index + 1} name`);
    if (requiredName) errors.push(requiredName);
  });

  // Validate pre-tax deductions
  scenario.preTaxDeductions.forEach((deduction, index) => {
    const amountError = validateNonNegative(deduction.amount, `Deduction #${index + 1} amount`);
    if (amountError) errors.push(amountError);

    if (deduction.isPercentage) {
      const percentError = validatePercentage(deduction.amount, `Deduction #${index + 1} percentage`);
      if (percentError) errors.push(percentError);
    }
  });

  // Validate taxes
  scenario.taxes.forEach((tax, index) => {
    const fields = [
      { value: tax.federalWithholding, name: 'Federal withholding' },
      { value: tax.stateWithholding, name: 'State withholding' },
      { value: tax.localWithholding, name: 'Local withholding' },
      { value: tax.socialSecurity, name: 'Social Security' },
      { value: tax.medicare, name: 'Medicare' },
    ];

    fields.forEach(field => {
      const error = validateNonNegative(field.value, `Tax #${index + 1} ${field.name}`);
      if (error) errors.push(error);
    });
  });

  // Validate fixed costs
  scenario.fixedCosts.forEach((cost, index) => {
    const amountError = validateNonNegative(cost.monthlyAmount, `Fixed Cost #${index + 1} amount`);
    if (amountError) errors.push(amountError);

    const requiredName = validateRequired(cost.name, `Fixed Cost #${index + 1} name`);
    if (requiredName) errors.push(requiredName);
  });

  // Validate retirement accounts
  scenario.retirementAccounts.forEach((account, index) => {
    const percentError = validatePercentage(
      account.contributionPercentage,
      `Retirement Account #${index + 1} contribution %`
    );
    if (percentError) errors.push(percentError);

    const limitError = validateNonNegative(account.annualLimit, `Retirement Account #${index + 1} limit`);
    if (limitError) errors.push(limitError);

    const targetError = validatePercentage(
      account.targetPercentOfLimit,
      `Retirement Account #${index + 1} target % of limit`
    );
    if (targetError) errors.push(targetError);
  });

  // Validate savings accounts
  scenario.savingsAccounts.forEach((account, index) => {
    const contribError = validateNonNegative(
      account.monthlyContribution,
      `Savings Account #${index + 1} contribution`
    );
    if (contribError) errors.push(contribError);
  });

  // Validate emergency fund
  const efTargetError = validateNonNegative(scenario.emergencyFund.targetAmount, 'Emergency Fund target');
  if (efTargetError) errors.push(efTargetError);

  const efContribError = validateNonNegative(
    scenario.emergencyFund.monthlyContribution,
    'Emergency Fund contribution'
  );
  if (efContribError) errors.push(efContribError);

  // Validate debts
  scenario.debts.forEach((debt, index) => {
    const balanceError = validateNonNegative(debt.currentBalance, `Debt #${index + 1} balance`);
    if (balanceError) errors.push(balanceError);

    const aprError = validateNonNegative(debt.apr, `Debt #${index + 1} APR`);
    if (aprError) errors.push(aprError);
  });

  // Core calculation requirements
  if (scenario.income.length === 0) {
    errors.push({
      isValid: false,
      field: 'income',
      severity: 'error',
      message: 'At least one income source is required for calculations',
    });
  }

  return errors;
}

// ============================================
// WARNINGS (Soft Validation)
// ============================================

/**
 * Generate warnings for a scenario (non-blocking issues)
 */
export function generateWarnings(scenario: Scenario): PlanWarnings {
  const warnings: ValidationResult[] = [];
  const breakdown = calculateMonthlyBreakdown(scenario);
  const annualGross = calculateAnnualGrossIncome(scenario.income);

  // Check if take-home is less than fixed costs
  const takeHomeBelowFixedCosts = breakdown.takeHomePay < breakdown.fixedCostsTotal;
  if (takeHomeBelowFixedCosts) {
    warnings.push({
      isValid: true,
      severity: 'warning',
      message: `Take-home pay ($${breakdown.takeHomePay.toFixed(2)}) is less than fixed costs ($${breakdown.fixedCostsTotal.toFixed(2)})`,
    });
  }

  // Check emergency fund status
  const emergencyFundBelowTarget =
    scenario.emergencyFund.currentBalance < scenario.emergencyFund.targetAmount;
  if (emergencyFundBelowTarget) {
    const deficit = scenario.emergencyFund.targetAmount - scenario.emergencyFund.currentBalance;
    warnings.push({
      isValid: true,
      severity: 'warning',
      message: `Emergency fund is $${deficit.toFixed(2)} below target`,
    });
  }

  // Check retirement over-contribution
  let retirementOverLimit = false;
  scenario.retirementAccounts.forEach(account => {
    const projection = calculateRetirementProjection(account, annualGross);
    if (projection.percentOfLimit > account.targetPercentOfLimit) {
      retirementOverLimit = true;
      warnings.push({
        isValid: true,
        severity: 'warning',
        message: `${account.name} contribution (${projection.percentOfLimit.toFixed(1)}%) exceeds target (${account.targetPercentOfLimit}%)`,
      });
    }
    if (projection.isOverLimit) {
      warnings.push({
        isValid: true,
        severity: 'warning',
        message: `${account.name} contribution exceeds IRS limit of $${account.annualLimit}`,
      });
    }
  });

  // Check for large unallocated remainder
  const largeUnallocatedRemainder =
    breakdown.remainderPercent > 20 && breakdown.remainder > 500;
  if (largeUnallocatedRemainder) {
    warnings.push({
      isValid: true,
      severity: 'warning',
      message: `Large unallocated remainder: $${breakdown.remainder.toFixed(2)} (${breakdown.remainderPercent.toFixed(1)}% of take-home)`,
    });
  }

  // Check credit card utilization
  scenario.creditCards.forEach(card => {
    if (card.creditLimit > 0) {
      const utilization = (card.currentBalance / card.creditLimit) * 100;
      if (utilization > card.utilizationTarget) {
        warnings.push({
          isValid: true,
          severity: 'warning',
          message: `${card.name} utilization (${utilization.toFixed(1)}%) exceeds target (${card.utilizationTarget}%)`,
        });
      }
    }
  });

  return {
    takeHomeBelowFixedCosts,
    emergencyFundBelowTarget,
    retirementOverLimit,
    largeUnallocatedRemainder,
    warnings,
  };
}

// ============================================
// FORM FIELD VALIDATORS
// ============================================

/**
 * Validator functions for form fields
 */
export const validators = {
  currency: (value: string): string | null => {
    const num = parseFloat(value);
    if (isNaN(num)) return 'Please enter a valid number';
    if (num < 0) return 'Amount cannot be negative';
    return null;
  },

  percentage: (value: string): string | null => {
    const num = parseFloat(value);
    if (isNaN(num)) return 'Please enter a valid number';
    if (num < 0 || num > 100) return 'Percentage must be between 0 and 100';
    return null;
  },

  required: (value: string): string | null => {
    if (!value || value.trim() === '') return 'This field is required';
    return null;
  },

  positiveInteger: (value: string): string | null => {
    const num = parseInt(value, 10);
    if (isNaN(num)) return 'Please enter a valid number';
    if (num < 1) return 'Must be at least 1';
    return null;
  },

  apr: (value: string): string | null => {
    const num = parseFloat(value);
    if (isNaN(num)) return 'Please enter a valid number';
    if (num < 0) return 'APR cannot be negative';
    if (num > 100) return 'APR seems unusually high';
    return null;
  },

  dayOfMonth: (value: string): string | null => {
    const num = parseInt(value, 10);
    if (isNaN(num)) return 'Please enter a valid day';
    if (num < 1 || num > 31) return 'Day must be between 1 and 31';
    return null;
  },
};
