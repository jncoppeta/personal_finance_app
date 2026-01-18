import { useState } from 'react';
import { useAppStore } from '../store';
import { formatCurrency } from '../utils/calculations';
import { BankAccount, SavingsAccount, RetirementAccount, TaxableInvestment } from '../types';
import { v4 as uuidv4 } from 'uuid';

export default function Accounts() {
  const { getActiveScenario, updateScenario } = useAppStore();
  const scenario = getActiveScenario();
  const [newAccount, setNewAccount] = useState<Partial<BankAccount>>({
    accountType: 'checking',
    isOpen: true,
  });

  // Edit state for bank accounts
  const [editingBankAccount, setEditingBankAccount] = useState<BankAccount | null>(null);
  const [editBankForm, setEditBankForm] = useState<Partial<BankAccount>>({});

  // Edit state for savings accounts
  const [editingSavingsAccount, setEditingSavingsAccount] = useState<SavingsAccount | null>(null);
  const [editSavingsForm, setEditSavingsForm] = useState<Partial<SavingsAccount>>({});

  // Edit state for retirement accounts
  const [editingRetirementAccount, setEditingRetirementAccount] = useState<RetirementAccount | null>(null);
  const [editRetirementForm, setEditRetirementForm] = useState<Partial<RetirementAccount>>({});

  // Edit state for taxable investments
  const [editingTaxableInvestment, setEditingTaxableInvestment] = useState<TaxableInvestment | null>(null);
  const [editTaxableForm, setEditTaxableForm] = useState<Partial<TaxableInvestment>>({});

  // Edit state for emergency fund balance
  const [editingEmergencyFund, setEditingEmergencyFund] = useState(false);
  const [editEmergencyBalance, setEditEmergencyBalance] = useState<number>(0);

  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  if (!scenario) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">🏦</div>
        <h2 className="empty-state-title">No Scenario Selected</h2>
        <p className="empty-state-description">Please select or create a scenario to view accounts.</p>
      </div>
    );
  }

  const handleAddAccount = () => {
    if (!newAccount.name || !newAccount.bankName) return;

    const account: BankAccount = {
      id: uuidv4(),
      name: newAccount.name,
      bankName: newAccount.bankName,
      accountType: newAccount.accountType as any || 'checking',
      apy: Number(newAccount.apy) || 0,
      minimumBalance: newAccount.minimumBalance ? Number(newAccount.minimumBalance) : undefined,
      currentBalance: Number(newAccount.currentBalance) || 0,
      isOpen: newAccount.isOpen ?? true,
    };

    updateScenario(scenario.id, { bankAccounts: [...scenario.bankAccounts, account] });
    setNewAccount({ accountType: 'checking', isOpen: true });
  };

  const handleRemoveAccount = (id: string) => {
    updateScenario(scenario.id, { bankAccounts: scenario.bankAccounts.filter(a => a.id !== id) });
  };

  // =====================
  // BANK ACCOUNT EDIT
  // =====================
  const validateBankAccount = (account: Partial<BankAccount>): string[] => {
    const errors: string[] = [];
    if ((account.currentBalance ?? 0) < 0) errors.push('Balance cannot be negative');
    if ((account.apy ?? 0) < 0 || (account.apy ?? 0) > 100) errors.push('APY must be between 0 and 100');
    if ((account.minimumBalance ?? 0) < 0) errors.push('Minimum balance cannot be negative');
    if (!account.name?.trim()) errors.push('Account name is required');
    if (!account.bankName?.trim()) errors.push('Bank name is required');
    return errors;
  };

  const handleEditBankAccount = (account: BankAccount) => {
    setEditingBankAccount(account);
    setEditBankForm({ ...account });
    setValidationErrors([]);
  };

  const handleSaveBankAccount = () => {
    const errors = validateBankAccount(editBankForm);
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    const updatedAccounts = scenario.bankAccounts.map(a =>
      a.id === editingBankAccount?.id ? { ...a, ...editBankForm } : a
    );
    updateScenario(scenario.id, { bankAccounts: updatedAccounts });
    setEditingBankAccount(null);
    setEditBankForm({});
    setValidationErrors([]);
  };

  const handleCancelBankEdit = () => {
    setEditingBankAccount(null);
    setEditBankForm({});
    setValidationErrors([]);
  };

  // =====================
  // SAVINGS ACCOUNT EDIT
  // =====================
  const validateSavingsAccount = (account: Partial<SavingsAccount>): string[] => {
    const errors: string[] = [];
    if ((account.currentBalance ?? 0) < 0) errors.push('Balance cannot be negative');
    if ((account.apy ?? 0) < 0 || (account.apy ?? 0) > 100) errors.push('APY must be between 0 and 100');
    if ((account.monthlyContribution ?? 0) < 0) errors.push('Monthly contribution cannot be negative');
    if (!account.name?.trim()) errors.push('Account name is required');
    return errors;
  };

  const handleEditSavingsAccount = (account: SavingsAccount) => {
    setEditingSavingsAccount(account);
    setEditSavingsForm({ ...account });
    setValidationErrors([]);
  };

  const handleSaveSavingsAccount = () => {
    const errors = validateSavingsAccount(editSavingsForm);
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    const updatedAccounts = scenario.savingsAccounts.map(a =>
      a.id === editingSavingsAccount?.id ? { ...a, ...editSavingsForm } : a
    );
    updateScenario(scenario.id, { savingsAccounts: updatedAccounts });
    setEditingSavingsAccount(null);
    setEditSavingsForm({});
    setValidationErrors([]);
  };

  const handleCancelSavingsEdit = () => {
    setEditingSavingsAccount(null);
    setEditSavingsForm({});
    setValidationErrors([]);
  };

  // =====================
  // RETIREMENT ACCOUNT EDIT
  // =====================
  const validateRetirementAccount = (account: Partial<RetirementAccount>): string[] => {
    const errors: string[] = [];
    if ((account.currentBalance ?? 0) < 0) errors.push('Balance cannot be negative');
    if ((account.contributionPercentage ?? 0) < 0 || (account.contributionPercentage ?? 0) > 100) {
      errors.push('Contribution percentage must be between 0 and 100');
    }
    if (!account.name?.trim()) errors.push('Account name is required');
    return errors;
  };

  const handleEditRetirementAccount = (account: RetirementAccount) => {
    setEditingRetirementAccount(account);
    setEditRetirementForm({ ...account });
    setValidationErrors([]);
  };

  const handleSaveRetirementAccount = () => {
    const errors = validateRetirementAccount(editRetirementForm);
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    const updatedAccounts = scenario.retirementAccounts.map(a =>
      a.id === editingRetirementAccount?.id ? { ...a, ...editRetirementForm } : a
    );
    updateScenario(scenario.id, { retirementAccounts: updatedAccounts });
    setEditingRetirementAccount(null);
    setEditRetirementForm({});
    setValidationErrors([]);
  };

  const handleCancelRetirementEdit = () => {
    setEditingRetirementAccount(null);
    setEditRetirementForm({});
    setValidationErrors([]);
  };

  // =====================
  // TAXABLE INVESTMENT EDIT
  // =====================
  const validateTaxableInvestment = (inv: Partial<TaxableInvestment>): string[] => {
    const errors: string[] = [];
    if ((inv.currentBalance ?? 0) < 0) errors.push('Balance cannot be negative');
    if ((inv.monthlyContribution ?? 0) < 0) errors.push('Monthly contribution cannot be negative');
    if (!inv.name?.trim()) errors.push('Account name is required');
    return errors;
  };

  const handleEditTaxableInvestment = (inv: TaxableInvestment) => {
    setEditingTaxableInvestment(inv);
    setEditTaxableForm({ ...inv });
    setValidationErrors([]);
  };

  const handleSaveTaxableInvestment = () => {
    const errors = validateTaxableInvestment(editTaxableForm);
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    const updatedInvestments = scenario.taxableInvestments.map(i =>
      i.id === editingTaxableInvestment?.id ? { ...i, ...editTaxableForm } : i
    );
    updateScenario(scenario.id, { taxableInvestments: updatedInvestments });
    setEditingTaxableInvestment(null);
    setEditTaxableForm({});
    setValidationErrors([]);
  };

  const handleCancelTaxableEdit = () => {
    setEditingTaxableInvestment(null);
    setEditTaxableForm({});
    setValidationErrors([]);
  };

  // =====================
  // EMERGENCY FUND EDIT
  // =====================
  const handleEditEmergencyFund = () => {
    setEditingEmergencyFund(true);
    setEditEmergencyBalance(scenario.emergencyFund.currentBalance);
    setValidationErrors([]);
  };

  const handleSaveEmergencyFund = () => {
    if (editEmergencyBalance < 0) {
      setValidationErrors(['Balance cannot be negative']);
      return;
    }

    updateScenario(scenario.id, {
      emergencyFund: { ...scenario.emergencyFund, currentBalance: editEmergencyBalance }
    });
    setEditingEmergencyFund(false);
    setValidationErrors([]);
  };

  const handleCancelEmergencyEdit = () => {
    setEditingEmergencyFund(false);
    setValidationErrors([]);
  };

  // Calculate totals by type
  const calculateTotals = () => {
    const totals = {
      retirement: 0,
      savings: 0,
      emergency: scenario.emergencyFund.currentBalance,
      taxable: 0,
      checking: 0,
    };

    scenario.retirementAccounts.forEach(a => {
      totals.retirement += a.currentBalance;
    });

    scenario.savingsAccounts.forEach(a => {
      totals.savings += a.currentBalance;
    });

    scenario.taxableInvestments.forEach(i => {
      totals.taxable += i.currentBalance;
    });

    scenario.bankAccounts.forEach(a => {
      if (a.accountType === 'checking') {
        totals.checking += a.currentBalance;
      } else if (a.accountType === 'savings' || a.accountType === 'money-market') {
        totals.savings += a.currentBalance;
      }
    });

    return totals;
  };

  const totals = calculateTotals();
  const totalNetWorth = totals.retirement + totals.savings + totals.emergency + totals.taxable + totals.checking;

  return (
    <div>
      <header className="mb-xl">
        <h1>Accounts Summary</h1>
        <p className="text-muted">{scenario.name}</p>
      </header>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-md mb-xl">
        <div className="card stat-card">
          <div className="stat-label">Total Assets</div>
          <div className="stat-value positive">{formatCurrency(totalNetWorth)}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Retirement</div>
          <div className="stat-value">{formatCurrency(totals.retirement)}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Savings + Emergency</div>
          <div className="stat-value">{formatCurrency(totals.savings + totals.emergency)}</div>
        </div>
      </div>

      {/* Accounts by Type */}
      <div className="grid grid-cols-2 gap-lg mb-xl">
        {/* Retirement Accounts */}
        <div className="card">
          <div className="card-header">
            <h3>Retirement Accounts</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {scenario.retirementAccounts.length > 0 ? (
              <table className="table">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Type</th>
                    <th className="table-currency">Balance</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {scenario.retirementAccounts.map(account => (
                    <tr key={account.id}>
                      <td>{account.name}</td>
                      <td className="text-muted">{account.accountType.toUpperCase()}</td>
                      <td className="table-currency">{formatCurrency(account.currentBalance)}</td>
                      <td>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleEditRetirementAccount(account)}
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                  <tr style={{ fontWeight: 600, backgroundColor: 'var(--color-gray-50)' }}>
                    <td colSpan={3}>Total</td>
                    <td className="table-currency">{formatCurrency(totals.retirement)}</td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <p>No retirement accounts. Add some in Edit Plan.</p>
              </div>
            )}
          </div>
        </div>

        {/* Savings & Emergency */}
        <div className="card">
          <div className="card-header">
            <h3>Savings & Emergency</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Type</th>
                  <th className="table-currency">Balance</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Emergency Fund</td>
                  <td className="text-muted">Emergency</td>
                  <td className="table-currency">{formatCurrency(scenario.emergencyFund.currentBalance)}</td>
                  <td>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={handleEditEmergencyFund}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
                {scenario.savingsAccounts.map(account => (
                  <tr key={account.id}>
                    <td>{account.name}</td>
                    <td className="text-muted">{account.accountType.toUpperCase()}</td>
                    <td className="table-currency">{formatCurrency(account.currentBalance)}</td>
                    <td>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleEditSavingsAccount(account)}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
                <tr style={{ fontWeight: 600, backgroundColor: 'var(--color-gray-50)' }}>
                  <td colSpan={3}>Total</td>
                  <td className="table-currency">{formatCurrency(totals.savings + totals.emergency)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Taxable Investments */}
        <div className="card">
          <div className="card-header">
            <h3>Taxable Investments</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {scenario.taxableInvestments.length > 0 ? (
              <table className="table">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Provider</th>
                    <th className="table-currency">Balance</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {scenario.taxableInvestments.map(inv => (
                    <tr key={inv.id}>
                      <td>{inv.name}</td>
                      <td className="text-muted">{inv.accountProvider || '-'}</td>
                      <td className="table-currency">{formatCurrency(inv.currentBalance)}</td>
                      <td>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleEditTaxableInvestment(inv)}
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                  <tr style={{ fontWeight: 600, backgroundColor: 'var(--color-gray-50)' }}>
                    <td colSpan={3}>Total</td>
                    <td className="table-currency">{formatCurrency(totals.taxable)}</td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <p>No taxable investments. Add some in Edit Plan.</p>
              </div>
            )}
          </div>
        </div>

        {/* Bank Accounts */}
        <div className="card">
          <div className="card-header flex justify-between items-center">
            <h3>Bank Accounts</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {scenario.bankAccounts.length > 0 ? (
              <table className="table">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Bank</th>
                    <th>APY</th>
                    <th className="table-currency">Balance</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {scenario.bankAccounts.map(account => (
                    <tr key={account.id}>
                      <td>
                        {account.name}
                        {!account.isOpen && <span className="badge badge-warning" style={{ marginLeft: '0.5rem' }}>Closed</span>}
                      </td>
                      <td className="text-muted">{account.bankName}</td>
                      <td>{account.apy}%</td>
                      <td className="table-currency">{formatCurrency(account.currentBalance)}</td>
                      <td>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleEditBankAccount(account)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-ghost btn-sm text-error"
                          onClick={() => handleRemoveAccount(account.id)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <p>No bank accounts added yet.</p>
              </div>
            )}

            {/* Add Bank Account Form */}
            <div className="p-lg border-t">
              <h4 className="mb-md">Add Bank Account</h4>
              <div className="grid grid-cols-2 gap-md">
                <div className="form-group">
                  <label className="form-label">Account Name</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., Primary Checking"
                    value={newAccount.name || ''}
                    onChange={e => setNewAccount({ ...newAccount, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Bank Name</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., Chase, Ally"
                    value={newAccount.bankName || ''}
                    onChange={e => setNewAccount({ ...newAccount, bankName: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Account Type</label>
                  <select
                    className="form-select"
                    value={newAccount.accountType}
                    onChange={e => setNewAccount({ ...newAccount, accountType: e.target.value as any })}
                  >
                    <option value="checking">Checking</option>
                    <option value="savings">Savings</option>
                    <option value="money-market">Money Market</option>
                    <option value="cd">CD</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">APY</label>
                  <div className="input-group">
                    <input
                      type="number"
                      className="form-input"
                      placeholder="0.5"
                      step="0.01"
                      value={newAccount.apy || ''}
                      onChange={e => setNewAccount({ ...newAccount, apy: parseFloat(e.target.value) || 0 })}
                    />
                    <span className="input-group-addon">%</span>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Current Balance</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      placeholder="0"
                      value={newAccount.currentBalance || ''}
                      onChange={e => setNewAccount({ ...newAccount, currentBalance: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Minimum Balance</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      placeholder="0"
                      value={newAccount.minimumBalance || ''}
                      onChange={e => setNewAccount({ ...newAccount, minimumBalance: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              </div>
              <button
                className="btn btn-primary mt-md"
                onClick={handleAddAccount}
                disabled={!newAccount.name || !newAccount.bankName}
              >
                Add Bank Account
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Bank Account Modal */}
      {editingBankAccount && (
        <div className="modal-overlay" onClick={handleCancelBankEdit}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Bank Account</h3>
              <button className="modal-close" onClick={handleCancelBankEdit}>&times;</button>
            </div>
            <div className="modal-body">
              {validationErrors.length > 0 && (
                <div className="alert alert-error mb-md">
                  {validationErrors.map((error, i) => <div key={i}>{error}</div>)}
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Account Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editBankForm.name || ''}
                  onChange={e => setEditBankForm({ ...editBankForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Bank Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editBankForm.bankName || ''}
                  onChange={e => setEditBankForm({ ...editBankForm, bankName: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Account Type</label>
                <select
                  className="form-select"
                  value={editBankForm.accountType || 'checking'}
                  onChange={e => setEditBankForm({ ...editBankForm, accountType: e.target.value as any })}
                >
                  <option value="checking">Checking</option>
                  <option value="savings">Savings</option>
                  <option value="money-market">Money Market</option>
                  <option value="cd">CD</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">APY (%)</label>
                <input
                  type="number"
                  className="form-input"
                  step="0.01"
                  value={editBankForm.apy ?? ''}
                  onChange={e => setEditBankForm({ ...editBankForm, apy: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Current Balance ($)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editBankForm.currentBalance ?? ''}
                  onChange={e => setEditBankForm({ ...editBankForm, currentBalance: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Minimum Balance ($)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editBankForm.minimumBalance ?? ''}
                  onChange={e => setEditBankForm({ ...editBankForm, minimumBalance: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">
                  <input
                    type="checkbox"
                    checked={editBankForm.isOpen ?? true}
                    onChange={e => setEditBankForm({ ...editBankForm, isOpen: e.target.checked })}
                    style={{ marginRight: '0.5rem' }}
                  />
                  Account is Open
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={handleCancelBankEdit}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveBankAccount}>Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Savings Account Modal */}
      {editingSavingsAccount && (
        <div className="modal-overlay" onClick={handleCancelSavingsEdit}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Savings Account</h3>
              <button className="modal-close" onClick={handleCancelSavingsEdit}>&times;</button>
            </div>
            <div className="modal-body">
              {validationErrors.length > 0 && (
                <div className="alert alert-error mb-md">
                  {validationErrors.map((error, i) => <div key={i}>{error}</div>)}
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Account Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editSavingsForm.name || ''}
                  onChange={e => setEditSavingsForm({ ...editSavingsForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Account Type</label>
                <select
                  className="form-select"
                  value={editSavingsForm.accountType || 'hysa'}
                  onChange={e => setEditSavingsForm({ ...editSavingsForm, accountType: e.target.value as any })}
                >
                  <option value="hysa">HYSA</option>
                  <option value="regular">Regular Savings</option>
                  <option value="cd">CD</option>
                  <option value="money-market">Money Market</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">APY (%)</label>
                <input
                  type="number"
                  className="form-input"
                  step="0.01"
                  value={editSavingsForm.apy ?? ''}
                  onChange={e => setEditSavingsForm({ ...editSavingsForm, apy: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Current Balance ($)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editSavingsForm.currentBalance ?? ''}
                  onChange={e => setEditSavingsForm({ ...editSavingsForm, currentBalance: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Monthly Contribution ($)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editSavingsForm.monthlyContribution ?? ''}
                  onChange={e => setEditSavingsForm({ ...editSavingsForm, monthlyContribution: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Target Balance ($)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editSavingsForm.targetBalance ?? ''}
                  onChange={e => setEditSavingsForm({ ...editSavingsForm, targetBalance: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={handleCancelSavingsEdit}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveSavingsAccount}>Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Retirement Account Modal */}
      {editingRetirementAccount && (
        <div className="modal-overlay" onClick={handleCancelRetirementEdit}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Retirement Account</h3>
              <button className="modal-close" onClick={handleCancelRetirementEdit}>&times;</button>
            </div>
            <div className="modal-body">
              {validationErrors.length > 0 && (
                <div className="alert alert-error mb-md">
                  {validationErrors.map((error, i) => <div key={i}>{error}</div>)}
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Account Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editRetirementForm.name || ''}
                  onChange={e => setEditRetirementForm({ ...editRetirementForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Account Type</label>
                <select
                  className="form-select"
                  value={editRetirementForm.accountType || '401k'}
                  onChange={e => setEditRetirementForm({ ...editRetirementForm, accountType: e.target.value as any })}
                >
                  <option value="401k">401(k)</option>
                  <option value="403b">403(b)</option>
                  <option value="traditional-ira">Traditional IRA</option>
                  <option value="roth-ira">Roth IRA</option>
                  <option value="sep-ira">SEP IRA</option>
                  <option value="simple-ira">SIMPLE IRA</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Current Balance ($)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editRetirementForm.currentBalance ?? ''}
                  onChange={e => setEditRetirementForm({ ...editRetirementForm, currentBalance: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Contribution Percentage (%)</label>
                <input
                  type="number"
                  className="form-input"
                  step="0.5"
                  value={editRetirementForm.contributionPercentage ?? ''}
                  onChange={e => setEditRetirementForm({ ...editRetirementForm, contributionPercentage: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Employer Match (%)</label>
                <input
                  type="number"
                  className="form-input"
                  step="0.5"
                  value={editRetirementForm.employerMatchPercentage ?? ''}
                  onChange={e => setEditRetirementForm({ ...editRetirementForm, employerMatchPercentage: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Employer Match Limit (% of salary)</label>
                <input
                  type="number"
                  className="form-input"
                  step="0.5"
                  value={editRetirementForm.employerMatchLimit ?? ''}
                  onChange={e => setEditRetirementForm({ ...editRetirementForm, employerMatchLimit: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Annual Contribution Limit ($)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editRetirementForm.annualLimit ?? ''}
                  onChange={e => setEditRetirementForm({ ...editRetirementForm, annualLimit: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={handleCancelRetirementEdit}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveRetirementAccount}>Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Taxable Investment Modal */}
      {editingTaxableInvestment && (
        <div className="modal-overlay" onClick={handleCancelTaxableEdit}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Taxable Investment</h3>
              <button className="modal-close" onClick={handleCancelTaxableEdit}>&times;</button>
            </div>
            <div className="modal-body">
              {validationErrors.length > 0 && (
                <div className="alert alert-error mb-md">
                  {validationErrors.map((error, i) => <div key={i}>{error}</div>)}
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Account Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editTaxableForm.name || ''}
                  onChange={e => setEditTaxableForm({ ...editTaxableForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Account Provider</label>
                <input
                  type="text"
                  className="form-input"
                  value={editTaxableForm.accountProvider || ''}
                  onChange={e => setEditTaxableForm({ ...editTaxableForm, accountProvider: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Current Balance ($)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editTaxableForm.currentBalance ?? ''}
                  onChange={e => setEditTaxableForm({ ...editTaxableForm, currentBalance: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Monthly Contribution ($)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editTaxableForm.monthlyContribution ?? ''}
                  onChange={e => setEditTaxableForm({ ...editTaxableForm, monthlyContribution: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={handleCancelTaxableEdit}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveTaxableInvestment}>Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Emergency Fund Modal */}
      {editingEmergencyFund && (
        <div className="modal-overlay" onClick={handleCancelEmergencyEdit}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Emergency Fund Balance</h3>
              <button className="modal-close" onClick={handleCancelEmergencyEdit}>&times;</button>
            </div>
            <div className="modal-body">
              {validationErrors.length > 0 && (
                <div className="alert alert-error mb-md">
                  {validationErrors.map((error, i) => <div key={i}>{error}</div>)}
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Current Balance ($)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editEmergencyBalance}
                  onChange={e => setEditEmergencyBalance(parseFloat(e.target.value) || 0)}
                />
              </div>
              <p className="text-muted text-sm">
                Target: {formatCurrency(scenario.emergencyFund.targetAmount)}
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={handleCancelEmergencyEdit}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveEmergencyFund}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
