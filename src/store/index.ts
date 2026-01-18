import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import { hybridStorage } from './storage';
import {
  Scenario,
  ChangelogEntry,
  ChangelogDiff,
  ScenarioSnapshot,
  Income,
  PreTaxDeduction,
  TaxSnapshot,
  FixedCost,
  RetirementAccount,
  TaxableInvestment,
  SavingsAccount,
  EmergencyFund,
  Debt,
  CreditCard,
  BankAccount,
  AllocationBucket,
  SpendingGroup,
} from '../types';

// ============================================
// DEFAULT VALUES
// ============================================

const createDefaultEmergencyFund = (): EmergencyFund => ({
  targetAmount: 10000,
  currentBalance: 0,
  monthlyContribution: 0,
  redirectWhenTargetMet: true,
  redirectToAccountId: undefined,
});

const createDefaultScenario = (name: string): Scenario => ({
  id: uuidv4(),
  name,
  description: '',
  isActive: false,
  isArchived: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  income: [],
  preTaxDeductions: [],
  taxes: [],
  allocationBuckets: [],
  fixedCosts: [],
  retirementAccounts: [],
  taxableInvestments: [],
  savingsAccounts: [],
  emergencyFund: createDefaultEmergencyFund(),
  debts: [],
  creditCards: [],
  bankAccounts: [],
  allocationOrder: ['fixed-costs', 'investments', 'savings', 'guilt-free'],
  retirementLimitYear: new Date().getFullYear(),
});

// ============================================
// DIFF GENERATION
// ============================================

function generateDiffs(
  oldScenario: Scenario,
  newScenario: Scenario
): ChangelogDiff[] {
  const diffs: ChangelogDiff[] = [];

  // Helper to compare arrays by ID
  const compareArrays = <T extends { id: string; name?: string }>(
    category: string,
    oldArr: T[],
    newArr: T[],
    getDisplayValue: (item: T) => string
  ) => {
    const oldMap = new Map(oldArr.map(item => [item.id, item]));
    const newMap = new Map(newArr.map(item => [item.id, item]));

    // Check for additions
    newArr.forEach(item => {
      if (!oldMap.has(item.id)) {
        diffs.push({
          field: item.id,
          category,
          oldValue: null,
          newValue: getDisplayValue(item),
          description: `Added ${category}: ${getDisplayValue(item)}`,
        });
      }
    });

    // Check for removals
    oldArr.forEach(item => {
      if (!newMap.has(item.id)) {
        diffs.push({
          field: item.id,
          category,
          oldValue: getDisplayValue(item),
          newValue: null,
          description: `Removed ${category}: ${getDisplayValue(item)}`,
        });
      }
    });

    // Check for modifications
    oldArr.forEach(oldItem => {
      const newItem = newMap.get(oldItem.id);
      if (newItem && JSON.stringify(oldItem) !== JSON.stringify(newItem)) {
        diffs.push({
          field: oldItem.id,
          category,
          oldValue: getDisplayValue(oldItem),
          newValue: getDisplayValue(newItem),
          description: `Updated ${category}: ${getDisplayValue(oldItem)} → ${getDisplayValue(newItem)}`,
        });
      }
    });
  };

  // Compare income
  compareArrays('Income', oldScenario.income, newScenario.income, i => i.name);

  // Compare pre-tax deductions
  compareArrays(
    'Pre-tax Deduction',
    oldScenario.preTaxDeductions,
    newScenario.preTaxDeductions,
    d => `${d.name} (${d.amount}${d.isPercentage ? '%' : ''})`
  );

  // Compare taxes
  compareArrays('Taxes', oldScenario.taxes, newScenario.taxes, t =>
    `Federal: $${t.federalWithholding}`
  );

  // Compare fixed costs
  compareArrays('Fixed Cost', oldScenario.fixedCosts, newScenario.fixedCosts, c =>
    `${c.name}: $${c.monthlyAmount}`
  );

  // Compare retirement accounts
  compareArrays(
    'Retirement Account',
    oldScenario.retirementAccounts,
    newScenario.retirementAccounts,
    a => `${a.name} (${a.contributionPercentage}%)`
  );

  // Compare taxable investments
  compareArrays(
    'Taxable Investment',
    oldScenario.taxableInvestments,
    newScenario.taxableInvestments,
    i => `${i.name}: $${i.monthlyContribution}/mo`
  );

  // Compare savings accounts
  compareArrays(
    'Savings Account',
    oldScenario.savingsAccounts,
    newScenario.savingsAccounts,
    a => `${a.name}: $${a.monthlyContribution}/mo`
  );

  // Compare emergency fund
  if (JSON.stringify(oldScenario.emergencyFund) !== JSON.stringify(newScenario.emergencyFund)) {
    const ef = newScenario.emergencyFund;
    diffs.push({
      field: 'emergencyFund',
      category: 'Emergency Fund',
      oldValue: `$${oldScenario.emergencyFund.targetAmount}`,
      newValue: `$${ef.targetAmount}`,
      description: `Emergency Fund target: $${oldScenario.emergencyFund.targetAmount} → $${ef.targetAmount}`,
    });
  }

  // Compare debts
  compareArrays('Debt', oldScenario.debts, newScenario.debts, d =>
    `${d.name}: $${d.currentBalance}`
  );

  // Compare credit cards
  compareArrays('Credit Card', oldScenario.creditCards, newScenario.creditCards, c =>
    `${c.name}: $${c.currentBalance}`
  );

  // Compare bank accounts
  compareArrays('Bank Account', oldScenario.bankAccounts, newScenario.bankAccounts, a =>
    `${a.name}: $${a.currentBalance}`
  );

  return diffs;
}

// ============================================
// STORE INTERFACE
// ============================================

interface AppStore {
  // State
  scenarios: Scenario[];
  activeScenarioId: string | null;
  changelog: ChangelogEntry[];
  snapshots: ScenarioSnapshot[];

  // Scenario CRUD
  createScenario: (name: string, description?: string) => Scenario;
  duplicateScenario: (scenarioId: string, newName: string) => Scenario | null;
  archiveScenario: (scenarioId: string) => void;
  deleteScenario: (scenarioId: string) => void;
  setActiveScenario: (scenarioId: string) => void;
  updateScenario: (scenarioId: string, updates: Partial<Scenario>, userNote?: string) => void;

  // Get active scenario
  getActiveScenario: () => Scenario | null;

  // Income
  addIncome: (scenarioId: string, income: Omit<Income, 'id'>) => void;
  updateIncome: (scenarioId: string, incomeId: string, updates: Partial<Income>) => void;
  removeIncome: (scenarioId: string, incomeId: string) => void;

  // Pre-tax deductions
  addPreTaxDeduction: (scenarioId: string, deduction: Omit<PreTaxDeduction, 'id'>) => void;
  updatePreTaxDeduction: (scenarioId: string, deductionId: string, updates: Partial<PreTaxDeduction>) => void;
  removePreTaxDeduction: (scenarioId: string, deductionId: string) => void;

  // Taxes
  addTaxSnapshot: (scenarioId: string, tax: Omit<TaxSnapshot, 'id'>) => void;
  updateTaxSnapshot: (scenarioId: string, taxId: string, updates: Partial<TaxSnapshot>) => void;
  removeTaxSnapshot: (scenarioId: string, taxId: string) => void;

  // Fixed costs
  addFixedCost: (scenarioId: string, cost: Omit<FixedCost, 'id'>) => void;
  updateFixedCost: (scenarioId: string, costId: string, updates: Partial<FixedCost>) => void;
  removeFixedCost: (scenarioId: string, costId: string) => void;

  // Retirement accounts
  addRetirementAccount: (scenarioId: string, account: Omit<RetirementAccount, 'id'>) => void;
  updateRetirementAccount: (scenarioId: string, accountId: string, updates: Partial<RetirementAccount>) => void;
  removeRetirementAccount: (scenarioId: string, accountId: string) => void;

  // Taxable investments
  addTaxableInvestment: (scenarioId: string, investment: Omit<TaxableInvestment, 'id'>) => void;
  updateTaxableInvestment: (scenarioId: string, investmentId: string, updates: Partial<TaxableInvestment>) => void;
  removeTaxableInvestment: (scenarioId: string, investmentId: string) => void;

  // Savings accounts
  addSavingsAccount: (scenarioId: string, account: Omit<SavingsAccount, 'id'>) => void;
  updateSavingsAccount: (scenarioId: string, accountId: string, updates: Partial<SavingsAccount>) => void;
  removeSavingsAccount: (scenarioId: string, accountId: string) => void;

  // Emergency fund
  updateEmergencyFund: (scenarioId: string, updates: Partial<EmergencyFund>) => void;

  // Debts
  addDebt: (scenarioId: string, debt: Omit<Debt, 'id'>) => void;
  updateDebt: (scenarioId: string, debtId: string, updates: Partial<Debt>) => void;
  removeDebt: (scenarioId: string, debtId: string) => void;

  // Credit cards
  addCreditCard: (scenarioId: string, card: Omit<CreditCard, 'id'>) => void;
  updateCreditCard: (scenarioId: string, cardId: string, updates: Partial<CreditCard>) => void;
  removeCreditCard: (scenarioId: string, cardId: string) => void;

  // Bank accounts
  addBankAccount: (scenarioId: string, account: Omit<BankAccount, 'id'>) => void;
  updateBankAccount: (scenarioId: string, accountId: string, updates: Partial<BankAccount>) => void;
  removeBankAccount: (scenarioId: string, accountId: string) => void;

  // Changelog
  getChangelogForScenario: (scenarioId: string) => ChangelogEntry[];
  addChangelogNote: (entryId: string, note: string) => void;

  // Snapshots
  getSnapshotsForScenario: (scenarioId: string) => ScenarioSnapshot[];
  restoreSnapshot: (snapshotId: string) => void;
}

// ============================================
// STORE IMPLEMENTATION
// ============================================

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      // Initial state
      scenarios: [],
      activeScenarioId: null,
      changelog: [],
      snapshots: [],

      // Get active scenario
      getActiveScenario: () => {
        const { scenarios, activeScenarioId } = get();
        return scenarios.find(s => s.id === activeScenarioId) || null;
      },

      // Scenario CRUD
      createScenario: (name, description) => {
        const newScenario = createDefaultScenario(name);
        if (description) newScenario.description = description;

        set(state => {
          const isFirst = state.scenarios.length === 0;
          newScenario.isActive = isFirst;

          const newChangelog: ChangelogEntry = {
            id: uuidv4(),
            scenarioId: newScenario.id,
            timestamp: new Date().toISOString(),
            changes: [{
              field: 'scenario',
              category: 'Scenario',
              oldValue: null,
              newValue: name,
              description: `Created plan: "${name}"`,
            }],
          };

          return {
            scenarios: [...state.scenarios, newScenario],
            activeScenarioId: isFirst ? newScenario.id : state.activeScenarioId,
            changelog: [...state.changelog, newChangelog],
          };
        });

        return newScenario;
      },

      duplicateScenario: (scenarioId, newName) => {
        const state = get();
        const original = state.scenarios.find(s => s.id === scenarioId);
        if (!original) return null;

        const duplicate: Scenario = {
          ...JSON.parse(JSON.stringify(original)),
          id: uuidv4(),
          name: newName,
          isActive: false,
          isArchived: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        // Generate new IDs for all nested entities
        duplicate.income = duplicate.income.map(i => ({ ...i, id: uuidv4() }));
        duplicate.preTaxDeductions = duplicate.preTaxDeductions.map(d => ({ ...d, id: uuidv4() }));
        duplicate.taxes = duplicate.taxes.map(t => ({ ...t, id: uuidv4() }));
        duplicate.fixedCosts = duplicate.fixedCosts.map(c => ({ ...c, id: uuidv4() }));
        duplicate.retirementAccounts = duplicate.retirementAccounts.map(a => ({ ...a, id: uuidv4() }));
        duplicate.taxableInvestments = duplicate.taxableInvestments.map(i => ({ ...i, id: uuidv4() }));
        duplicate.savingsAccounts = duplicate.savingsAccounts.map(a => ({ ...a, id: uuidv4() }));
        duplicate.debts = duplicate.debts.map(d => ({ ...d, id: uuidv4() }));
        duplicate.creditCards = duplicate.creditCards.map(c => ({ ...c, id: uuidv4() }));
        duplicate.bankAccounts = duplicate.bankAccounts.map(a => ({ ...a, id: uuidv4() }));

        const newChangelog: ChangelogEntry = {
          id: uuidv4(),
          scenarioId: duplicate.id,
          timestamp: new Date().toISOString(),
          changes: [{
            field: 'scenario',
            category: 'Scenario',
            oldValue: original.name,
            newValue: newName,
            description: `Duplicated from "${original.name}"`,
          }],
        };

        set(state => ({
          scenarios: [...state.scenarios, duplicate],
          changelog: [...state.changelog, newChangelog],
        }));

        return duplicate;
      },

      archiveScenario: (scenarioId) => {
        set(state => ({
          scenarios: state.scenarios.map(s =>
            s.id === scenarioId ? { ...s, isArchived: true, updatedAt: new Date().toISOString() } : s
          ),
        }));
      },

      deleteScenario: (scenarioId) => {
        set(state => ({
          scenarios: state.scenarios.filter(s => s.id !== scenarioId),
          activeScenarioId: state.activeScenarioId === scenarioId ? null : state.activeScenarioId,
        }));
      },

      setActiveScenario: (scenarioId) => {
        set(state => ({
          scenarios: state.scenarios.map(s => ({
            ...s,
            isActive: s.id === scenarioId,
          })),
          activeScenarioId: scenarioId,
        }));
      },

      updateScenario: (scenarioId, updates, userNote) => {
        set(state => {
          const oldScenario = state.scenarios.find(s => s.id === scenarioId);
          if (!oldScenario) return state;

          const newScenario = {
            ...oldScenario,
            ...updates,
            updatedAt: new Date().toISOString(),
          };

          // Generate changelog entry
          const diffs = generateDiffs(oldScenario, newScenario);

          // Create snapshot
          const snapshot: ScenarioSnapshot = {
            id: uuidv4(),
            scenarioId,
            timestamp: new Date().toISOString(),
            data: JSON.parse(JSON.stringify(oldScenario)),
          };

          const changelogEntry: ChangelogEntry = {
            id: uuidv4(),
            scenarioId,
            timestamp: new Date().toISOString(),
            changes: diffs,
            userNote,
            snapshotId: snapshot.id,
          };

          return {
            scenarios: state.scenarios.map(s => (s.id === scenarioId ? newScenario : s)),
            changelog: diffs.length > 0 ? [...state.changelog, changelogEntry] : state.changelog,
            snapshots: diffs.length > 0 ? [...state.snapshots, snapshot] : state.snapshots,
          };
        });
      },

      // Income methods
      addIncome: (scenarioId, income) => {
        const newIncome: Income = { ...income, id: uuidv4() };
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            income: [...scenario.income, newIncome],
          });
          return state;
        });
      },

      updateIncome: (scenarioId, incomeId, updates) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            income: scenario.income.map(i => (i.id === incomeId ? { ...i, ...updates } : i)),
          });
          return state;
        });
      },

      removeIncome: (scenarioId, incomeId) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            income: scenario.income.filter(i => i.id !== incomeId),
          });
          return state;
        });
      },

      // Pre-tax deduction methods
      addPreTaxDeduction: (scenarioId, deduction) => {
        const newDeduction: PreTaxDeduction = { ...deduction, id: uuidv4() };
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            preTaxDeductions: [...scenario.preTaxDeductions, newDeduction],
          });
          return state;
        });
      },

      updatePreTaxDeduction: (scenarioId, deductionId, updates) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            preTaxDeductions: scenario.preTaxDeductions.map(d =>
              d.id === deductionId ? { ...d, ...updates } : d
            ),
          });
          return state;
        });
      },

      removePreTaxDeduction: (scenarioId, deductionId) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            preTaxDeductions: scenario.preTaxDeductions.filter(d => d.id !== deductionId),
          });
          return state;
        });
      },

      // Tax snapshot methods
      addTaxSnapshot: (scenarioId, tax) => {
        const newTax: TaxSnapshot = { ...tax, id: uuidv4() };
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            taxes: [...scenario.taxes, newTax],
          });
          return state;
        });
      },

      updateTaxSnapshot: (scenarioId, taxId, updates) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            taxes: scenario.taxes.map(t => (t.id === taxId ? { ...t, ...updates } : t)),
          });
          return state;
        });
      },

      removeTaxSnapshot: (scenarioId, taxId) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            taxes: scenario.taxes.filter(t => t.id !== taxId),
          });
          return state;
        });
      },

      // Fixed cost methods
      addFixedCost: (scenarioId, cost) => {
        const newCost: FixedCost = { ...cost, id: uuidv4() };
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            fixedCosts: [...scenario.fixedCosts, newCost],
          });
          return state;
        });
      },

      updateFixedCost: (scenarioId, costId, updates) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            fixedCosts: scenario.fixedCosts.map(c => (c.id === costId ? { ...c, ...updates } : c)),
          });
          return state;
        });
      },

      removeFixedCost: (scenarioId, costId) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            fixedCosts: scenario.fixedCosts.filter(c => c.id !== costId),
          });
          return state;
        });
      },

      // Retirement account methods
      addRetirementAccount: (scenarioId, account) => {
        const newAccount: RetirementAccount = { ...account, id: uuidv4() };
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            retirementAccounts: [...scenario.retirementAccounts, newAccount],
          });
          return state;
        });
      },

      updateRetirementAccount: (scenarioId, accountId, updates) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            retirementAccounts: scenario.retirementAccounts.map(a =>
              a.id === accountId ? { ...a, ...updates } : a
            ),
          });
          return state;
        });
      },

      removeRetirementAccount: (scenarioId, accountId) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            retirementAccounts: scenario.retirementAccounts.filter(a => a.id !== accountId),
          });
          return state;
        });
      },

      // Taxable investment methods
      addTaxableInvestment: (scenarioId, investment) => {
        const newInvestment: TaxableInvestment = { ...investment, id: uuidv4() };
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            taxableInvestments: [...scenario.taxableInvestments, newInvestment],
          });
          return state;
        });
      },

      updateTaxableInvestment: (scenarioId, investmentId, updates) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            taxableInvestments: scenario.taxableInvestments.map(i =>
              i.id === investmentId ? { ...i, ...updates } : i
            ),
          });
          return state;
        });
      },

      removeTaxableInvestment: (scenarioId, investmentId) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            taxableInvestments: scenario.taxableInvestments.filter(i => i.id !== investmentId),
          });
          return state;
        });
      },

      // Savings account methods
      addSavingsAccount: (scenarioId, account) => {
        const newAccount: SavingsAccount = { ...account, id: uuidv4() };
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            savingsAccounts: [...scenario.savingsAccounts, newAccount],
          });
          return state;
        });
      },

      updateSavingsAccount: (scenarioId, accountId, updates) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            savingsAccounts: scenario.savingsAccounts.map(a =>
              a.id === accountId ? { ...a, ...updates } : a
            ),
          });
          return state;
        });
      },

      removeSavingsAccount: (scenarioId, accountId) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            savingsAccounts: scenario.savingsAccounts.filter(a => a.id !== accountId),
          });
          return state;
        });
      },

      // Emergency fund
      updateEmergencyFund: (scenarioId, updates) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            emergencyFund: { ...scenario.emergencyFund, ...updates },
          });
          return state;
        });
      },

      // Debt methods
      addDebt: (scenarioId, debt) => {
        const newDebt: Debt = { ...debt, id: uuidv4() };
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            debts: [...scenario.debts, newDebt],
          });
          return state;
        });
      },

      updateDebt: (scenarioId, debtId, updates) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            debts: scenario.debts.map(d => (d.id === debtId ? { ...d, ...updates } : d)),
          });
          return state;
        });
      },

      removeDebt: (scenarioId, debtId) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            debts: scenario.debts.filter(d => d.id !== debtId),
          });
          return state;
        });
      },

      // Credit card methods
      addCreditCard: (scenarioId, card) => {
        const newCard: CreditCard = { ...card, id: uuidv4() };
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            creditCards: [...scenario.creditCards, newCard],
          });
          return state;
        });
      },

      updateCreditCard: (scenarioId, cardId, updates) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            creditCards: scenario.creditCards.map(c => (c.id === cardId ? { ...c, ...updates } : c)),
          });
          return state;
        });
      },

      removeCreditCard: (scenarioId, cardId) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            creditCards: scenario.creditCards.filter(c => c.id !== cardId),
          });
          return state;
        });
      },

      // Bank account methods
      addBankAccount: (scenarioId, account) => {
        const newAccount: BankAccount = { ...account, id: uuidv4() };
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            bankAccounts: [...scenario.bankAccounts, newAccount],
          });
          return state;
        });
      },

      updateBankAccount: (scenarioId, accountId, updates) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            bankAccounts: scenario.bankAccounts.map(a =>
              a.id === accountId ? { ...a, ...updates } : a
            ),
          });
          return state;
        });
      },

      removeBankAccount: (scenarioId, accountId) => {
        set(state => {
          const scenario = state.scenarios.find(s => s.id === scenarioId);
          if (!scenario) return state;

          get().updateScenario(scenarioId, {
            bankAccounts: scenario.bankAccounts.filter(a => a.id !== accountId),
          });
          return state;
        });
      },

      // Changelog methods
      getChangelogForScenario: (scenarioId) => {
        return get().changelog.filter(entry => entry.scenarioId === scenarioId);
      },

      addChangelogNote: (entryId, note) => {
        set(state => ({
          changelog: state.changelog.map(entry =>
            entry.id === entryId ? { ...entry, userNote: note } : entry
          ),
        }));
      },

      // Snapshot methods
      getSnapshotsForScenario: (scenarioId) => {
        return get().snapshots.filter(s => s.scenarioId === scenarioId);
      },

      restoreSnapshot: (snapshotId) => {
        const snapshot = get().snapshots.find(s => s.id === snapshotId);
        if (!snapshot) return;

        set(state => ({
          scenarios: state.scenarios.map(s =>
            s.id === snapshot.scenarioId
              ? { ...snapshot.data, updatedAt: new Date().toISOString() }
              : s
          ),
        }));
      },
    }),
    {
      name: 'income-distribution-planner',
      storage: hybridStorage,
    }
  )
);

// Re-export storage utilities
export { initializeStorage, isUsingApi, isApiAvailable } from './storage';
