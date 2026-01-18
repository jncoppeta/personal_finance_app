import { useState } from 'react';
import { useAppStore } from '../store';
import { Frequency, Income, PreTaxDeduction, TaxSnapshot, FixedCost, RetirementAccount, TaxableInvestment, SavingsAccount, Scenario } from '../types';
import { formatCurrency } from '../utils/calculations';
import { v4 as uuidv4 } from 'uuid';

type Section = 'income' | 'deductions' | 'taxes' | 'fixed-costs' | 'investments' | 'savings' | 'emergency';

const SECTIONS: { id: Section; label: string; icon: string }[] = [
  { id: 'income', label: 'Income', icon: '💰' },
  { id: 'deductions', label: 'Pre-Tax Deductions', icon: '📋' },
  { id: 'taxes', label: 'Taxes', icon: '🏛️' },
  { id: 'fixed-costs', label: 'Fixed Costs', icon: '🏠' },
  { id: 'investments', label: 'Investments', icon: '📈' },
  { id: 'savings', label: 'Savings', icon: '💵' },
  { id: 'emergency', label: 'Emergency Fund', icon: '🛡️' },
];

const FREQUENCY_OPTIONS: { value: Frequency; label: string }[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Bi-weekly' },
  { value: 'semi-monthly', label: 'Semi-monthly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'annual', label: 'Annual' },
];

export default function EditPlan() {
  const { getActiveScenario, updateScenario } = useAppStore();
  const scenario = getActiveScenario();
  const [activeSection, setActiveSection] = useState<Section>('income');

  if (!scenario) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">✏️</div>
        <h2 className="empty-state-title">No Scenario Selected</h2>
        <p className="empty-state-description">Please select or create a scenario to edit.</p>
      </div>
    );
  }

  const handleUpdateScenario = (updates: Partial<typeof scenario>) => {
    updateScenario(scenario.id, updates);
  };

  return (
    <div>
      <header className="mb-xl">
        <h1>Edit Plan</h1>
        <p className="text-muted">{scenario.name}</p>
      </header>

      <div className="flex gap-xl">
        {/* Section Navigation */}
        <nav style={{ width: '200px', flexShrink: 0 }}>
          <div className="card" style={{ position: 'sticky', top: 'var(--spacing-lg)' }}>
            <div className="card-body" style={{ padding: 'var(--spacing-sm)' }}>
              {SECTIONS.map(section => (
                <button
                  key={section.id}
                  className={`nav-link w-full text-left ${activeSection === section.id ? 'active' : ''}`}
                  onClick={() => setActiveSection(section.id)}
                  style={{ display: 'block', textAlign: 'left' }}
                >
                  <span style={{ marginRight: '0.5rem' }}>{section.icon}</span>
                  {section.label}
                </button>
              ))}
            </div>
          </div>
        </nav>

        {/* Section Content */}
        <div style={{ flex: 1 }}>
          {activeSection === 'income' && (
            <IncomeSection scenario={scenario} onUpdate={handleUpdateScenario} />
          )}
          {activeSection === 'deductions' && (
            <DeductionsSection scenario={scenario} onUpdate={handleUpdateScenario} />
          )}
          {activeSection === 'taxes' && (
            <TaxesSection scenario={scenario} onUpdate={handleUpdateScenario} />
          )}
          {activeSection === 'fixed-costs' && (
            <FixedCostsSection scenario={scenario} onUpdate={handleUpdateScenario} />
          )}
          {activeSection === 'investments' && (
            <InvestmentsSection scenario={scenario} onUpdate={handleUpdateScenario} />
          )}
          {activeSection === 'savings' && (
            <SavingsSection scenario={scenario} onUpdate={handleUpdateScenario} />
          )}
          {activeSection === 'emergency' && (
            <EmergencyFundSection scenario={scenario} onUpdate={handleUpdateScenario} />
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================
// INCOME SECTION
// ============================================

interface SectionProps {
  scenario: Scenario;
  onUpdate: (updates: Partial<Scenario>) => void;
}

function IncomeSection({ scenario, onUpdate }: SectionProps) {
  const [editingIncome, setEditingIncome] = useState<Income | null>(null);
  const [editForm, setEditForm] = useState<Partial<Income>>({});
  const [newIncome, setNewIncome] = useState<Partial<Income>>({});

  const handleAdd = () => {
    if (!newIncome.name || !newIncome.grossAmount) return;

    const income: Income = {
      id: uuidv4(),
      name: newIncome.name,
      grossAmount: Number(newIncome.grossAmount),
      frequency: newIncome.frequency || 'biweekly',
      bonusAmount: newIncome.bonusAmount ? Number(newIncome.bonusAmount) : undefined,
      bonusFrequency: newIncome.bonusFrequency,
    };

    onUpdate({ income: [...scenario.income, income] });
    setNewIncome({});
  };

  const handleRemove = (id: string) => {
    onUpdate({ income: scenario.income.filter(i => i.id !== id) });
  };

  const handleEdit = (income: Income) => {
    setEditingIncome(income);
    setEditForm({ ...income });
  };

  const handleSaveEdit = () => {
    if (!editingIncome || !editForm.name || !editForm.grossAmount) return;
    onUpdate({
      income: scenario.income.map(i => (i.id === editingIncome.id ? { ...i, ...editForm } : i)),
    });
    setEditingIncome(null);
    setEditForm({});
  };

  const handleCancelEdit = () => {
    setEditingIncome(null);
    setEditForm({});
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2>💰 Income Sources</h2>
        <p className="text-sm text-muted mt-sm">Add your salary, wages, or other income sources.</p>
      </div>
      <div className="card-body">
        {/* Existing Income */}
        {scenario.income.length > 0 && (
          <div className="mb-lg">
            {scenario.income.map(income => (
              <div key={income.id} className="flex items-center justify-between p-md border rounded-md mb-sm">
                <div>
                  <div className="font-medium">{income.name}</div>
                  <div className="text-sm text-muted">
                    {formatCurrency(income.grossAmount)} / {income.frequency}
                    {income.bonusAmount && ` + ${formatCurrency(income.bonusAmount)} bonus`}
                  </div>
                </div>
                <div className="flex gap-sm">
                  <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(income)}>
                    Edit
                  </button>
                  <button className="btn btn-ghost btn-sm text-error" onClick={() => handleRemove(income.id)}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add New Income */}
        <div className="border rounded-lg p-lg bg-gray-50">
          <h4 className="mb-md">Add Income Source</h4>
          <div className="grid grid-cols-2 gap-md">
            <div className="form-group">
              <label className="form-label">Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., Primary Salary"
                value={newIncome.name || ''}
                onChange={e => setNewIncome({ ...newIncome, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Gross Amount</label>
              <div className="input-group">
                <span className="input-group-addon">$</span>
                <input
                  type="number"
                  className="form-input"
                  placeholder="0.00"
                  value={newIncome.grossAmount || ''}
                  onChange={e => setNewIncome({ ...newIncome, grossAmount: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Pay Frequency</label>
              <select
                className="form-select"
                value={newIncome.frequency || 'biweekly'}
                onChange={e => setNewIncome({ ...newIncome, frequency: e.target.value as Frequency })}
              >
                {FREQUENCY_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Annual Bonus (optional)</label>
              <div className="input-group">
                <span className="input-group-addon">$</span>
                <input
                  type="number"
                  className="form-input"
                  placeholder="0.00"
                  value={newIncome.bonusAmount || ''}
                  onChange={e => setNewIncome({ ...newIncome, bonusAmount: parseFloat(e.target.value) || undefined })}
                />
              </div>
            </div>
          </div>
          <button
            className="btn btn-primary mt-md"
            onClick={handleAdd}
            disabled={!newIncome.name || !newIncome.grossAmount}
          >
            Add Income
          </button>
        </div>
      </div>

      {/* Edit Income Modal */}
      {editingIncome && (
        <div className="modal-overlay" onClick={handleCancelEdit}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Income Source</h3>
              <button className="modal-close" onClick={handleCancelEdit}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Gross Amount</label>
                <div className="input-group">
                  <span className="input-group-addon">$</span>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.grossAmount || ''}
                    onChange={e => setEditForm({ ...editForm, grossAmount: parseFloat(e.target.value) || 0 })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Pay Frequency</label>
                <select
                  className="form-select"
                  value={editForm.frequency || 'biweekly'}
                  onChange={e => setEditForm({ ...editForm, frequency: e.target.value as Frequency })}
                >
                  {FREQUENCY_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Annual Bonus (optional)</label>
                <div className="input-group">
                  <span className="input-group-addon">$</span>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.bonusAmount || ''}
                    onChange={e => setEditForm({ ...editForm, bonusAmount: parseFloat(e.target.value) || undefined })}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={handleCancelEdit}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// PRE-TAX DEDUCTIONS SECTION
// ============================================

function DeductionsSection({ scenario, onUpdate }: SectionProps) {
  const [newDeduction, setNewDeduction] = useState<Partial<PreTaxDeduction>>({
    isPercentage: false,
    frequency: 'biweekly',
    category: 'other',
  });
  const [editingDeduction, setEditingDeduction] = useState<PreTaxDeduction | null>(null);
  const [editForm, setEditForm] = useState<Partial<PreTaxDeduction>>({});

  const handleAdd = () => {
    if (!newDeduction.name || newDeduction.amount === undefined) return;

    const deduction: PreTaxDeduction = {
      id: uuidv4(),
      name: newDeduction.name,
      amount: Number(newDeduction.amount),
      isPercentage: newDeduction.isPercentage || false,
      frequency: newDeduction.frequency || 'biweekly',
      category: newDeduction.category || 'other',
    };

    onUpdate({ preTaxDeductions: [...scenario.preTaxDeductions, deduction] });
    setNewDeduction({ isPercentage: false, frequency: 'biweekly', category: 'other' });
  };

  const handleRemove = (id: string) => {
    onUpdate({ preTaxDeductions: scenario.preTaxDeductions.filter(d => d.id !== id) });
  };

  const handleEdit = (deduction: PreTaxDeduction) => {
    setEditingDeduction(deduction);
    setEditForm({ ...deduction });
  };

  const handleSaveEdit = () => {
    if (!editingDeduction || !editForm.name) return;
    onUpdate({
      preTaxDeductions: scenario.preTaxDeductions.map(d =>
        d.id === editingDeduction.id ? { ...d, ...editForm } : d
      ),
    });
    setEditingDeduction(null);
    setEditForm({});
  };

  const handleCancelEdit = () => {
    setEditingDeduction(null);
    setEditForm({});
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2>📋 Pre-Tax Deductions</h2>
        <p className="text-sm text-muted mt-sm">401(k) contributions, health insurance, HSA, etc.</p>
      </div>
      <div className="card-body">
        {scenario.preTaxDeductions.length > 0 && (
          <div className="mb-lg">
            {scenario.preTaxDeductions.map(deduction => (
              <div key={deduction.id} className="flex items-center justify-between p-md border rounded-md mb-sm">
                <div>
                  <div className="font-medium">{deduction.name}</div>
                  <div className="text-sm text-muted">
                    {deduction.isPercentage ? `${deduction.amount}%` : formatCurrency(deduction.amount)} / {deduction.frequency}
                    <span className="badge badge-primary ml-sm" style={{ marginLeft: '0.5rem' }}>{deduction.category}</span>
                  </div>
                </div>
                <div className="flex gap-sm">
                  <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(deduction)}>
                    Edit
                  </button>
                  <button className="btn btn-ghost btn-sm text-error" onClick={() => handleRemove(deduction.id)}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="border rounded-lg p-lg bg-gray-50">
          <h4 className="mb-md">Add Deduction</h4>
          <div className="grid grid-cols-2 gap-md">
            <div className="form-group">
              <label className="form-label">Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., 401(k) Contribution"
                value={newDeduction.name || ''}
                onChange={e => setNewDeduction({ ...newDeduction, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                className="form-select"
                value={newDeduction.category}
                onChange={e => setNewDeduction({ ...newDeduction, category: e.target.value as any })}
              >
                <option value="retirement">Retirement</option>
                <option value="health">Health Insurance</option>
                <option value="hsa">HSA</option>
                <option value="fsa">FSA</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Amount</label>
              <div className="input-group">
                {!newDeduction.isPercentage && <span className="input-group-addon">$</span>}
                <input
                  type="number"
                  className="form-input"
                  placeholder="0"
                  min="0"
                  value={newDeduction.amount ?? ''}
                  onChange={e => setNewDeduction({ ...newDeduction, amount: e.target.value === '' ? undefined : parseFloat(e.target.value) })}
                />
                {newDeduction.isPercentage && <span className="input-group-addon">%</span>}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Amount Type</label>
              <select
                className="form-select"
                value={newDeduction.isPercentage ? 'percentage' : 'fixed'}
                onChange={e => setNewDeduction({ ...newDeduction, isPercentage: e.target.value === 'percentage' })}
              >
                <option value="fixed">Fixed Amount ($)</option>
                <option value="percentage">Percentage (%)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Frequency</label>
              <select
                className="form-select"
                value={newDeduction.frequency}
                onChange={e => setNewDeduction({ ...newDeduction, frequency: e.target.value as Frequency })}
              >
                {FREQUENCY_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          </div>
          <button
            className="btn btn-primary mt-md"
            onClick={handleAdd}
            disabled={!newDeduction.name || newDeduction.amount === undefined}
          >
            Add Deduction
          </button>
        </div>
      </div>

      {/* Edit Deduction Modal */}
      {editingDeduction && (
        <div className="modal-overlay" onClick={handleCancelEdit}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Deduction</h3>
              <button className="modal-close" onClick={handleCancelEdit}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={editForm.category || 'other'}
                  onChange={e => setEditForm({ ...editForm, category: e.target.value as any })}
                >
                  <option value="retirement">Retirement</option>
                  <option value="health">Health Insurance</option>
                  <option value="hsa">HSA</option>
                  <option value="fsa">FSA</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount</label>
                <div className="input-group">
                  {!editForm.isPercentage && <span className="input-group-addon">$</span>}
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={editForm.amount ?? ''}
                    onChange={e => setEditForm({ ...editForm, amount: e.target.value === '' ? 0 : parseFloat(e.target.value) })}
                  />
                  {editForm.isPercentage && <span className="input-group-addon">%</span>}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Amount Type</label>
                <select
                  className="form-select"
                  value={editForm.isPercentage ? 'percentage' : 'fixed'}
                  onChange={e => setEditForm({ ...editForm, isPercentage: e.target.value === 'percentage' })}
                >
                  <option value="fixed">Fixed Amount ($)</option>
                  <option value="percentage">Percentage (%)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Frequency</label>
                <select
                  className="form-select"
                  value={editForm.frequency || 'biweekly'}
                  onChange={e => setEditForm({ ...editForm, frequency: e.target.value as Frequency })}
                >
                  {FREQUENCY_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={handleCancelEdit}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// TAXES SECTION
// ============================================

function TaxesSection({ scenario, onUpdate }: SectionProps) {
  const [newTax, setNewTax] = useState<Partial<TaxSnapshot>>({
    frequency: 'biweekly',
    effectiveDate: new Date().toISOString().split('T')[0],
  });
  const [editingTax, setEditingTax] = useState<TaxSnapshot | null>(null);
  const [editForm, setEditForm] = useState<Partial<TaxSnapshot>>({});

  const handleAdd = () => {
    const tax: TaxSnapshot = {
      id: uuidv4(),
      effectiveDate: newTax.effectiveDate || new Date().toISOString(),
      federalWithholding: Number(newTax.federalWithholding) || 0,
      stateWithholding: Number(newTax.stateWithholding) || 0,
      localWithholding: Number(newTax.localWithholding) || 0,
      socialSecurity: Number(newTax.socialSecurity) || 0,
      medicare: Number(newTax.medicare) || 0,
      frequency: newTax.frequency || 'biweekly',
    };

    onUpdate({ taxes: [...scenario.taxes, tax] });
    setNewTax({ frequency: 'biweekly', effectiveDate: new Date().toISOString().split('T')[0] });
  };

  const handleRemove = (id: string) => {
    onUpdate({ taxes: scenario.taxes.filter(t => t.id !== id) });
  };

  const handleEdit = (tax: TaxSnapshot) => {
    setEditingTax(tax);
    setEditForm({ ...tax, effectiveDate: tax.effectiveDate.split('T')[0] });
  };

  const handleSaveEdit = () => {
    if (!editingTax) return;
    onUpdate({
      taxes: scenario.taxes.map(t =>
        t.id === editingTax.id ? { ...t, ...editForm } : t
      ),
    });
    setEditingTax(null);
    setEditForm({});
  };

  const handleCancelEdit = () => {
    setEditingTax(null);
    setEditForm({});
  };

  const totalTax = (tax: TaxSnapshot) =>
    tax.federalWithholding + tax.stateWithholding + tax.localWithholding + tax.socialSecurity + tax.medicare;

  return (
    <div className="card">
      <div className="card-header">
        <h2>🏛️ Tax Withholdings</h2>
        <p className="text-sm text-muted mt-sm">Enter the tax amounts withheld from your paycheck.</p>
      </div>
      <div className="card-body">
        {scenario.taxes.length > 0 && (
          <div className="mb-lg">
            {scenario.taxes.map(tax => (
              <div key={tax.id} className="flex items-center justify-between p-md border rounded-md mb-sm">
                <div>
                  <div className="font-medium">Tax Snapshot - {new Date(tax.effectiveDate).toLocaleDateString()}</div>
                  <div className="text-sm text-muted">
                    Total: {formatCurrency(totalTax(tax))} / {tax.frequency}
                  </div>
                  <div className="text-xs text-muted mt-xs">
                    Federal: {formatCurrency(tax.federalWithholding)} |
                    State: {formatCurrency(tax.stateWithholding)} |
                    SS: {formatCurrency(tax.socialSecurity)} |
                    Medicare: {formatCurrency(tax.medicare)}
                  </div>
                </div>
                <div className="flex gap-sm">
                  <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(tax)}>
                    Edit
                  </button>
                  <button className="btn btn-ghost btn-sm text-error" onClick={() => handleRemove(tax.id)}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="border rounded-lg p-lg bg-gray-50">
          <h4 className="mb-md">Add Tax Snapshot</h4>
          <div className="grid grid-cols-2 gap-md">
            <div className="form-group">
              <label className="form-label">Effective Date</label>
              <input
                type="date"
                className="form-input"
                value={newTax.effectiveDate || ''}
                onChange={e => setNewTax({ ...newTax, effectiveDate: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Frequency</label>
              <select
                className="form-select"
                value={newTax.frequency}
                onChange={e => setNewTax({ ...newTax, frequency: e.target.value as Frequency })}
              >
                {FREQUENCY_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Federal Withholding</label>
              <div className="input-group">
                <span className="input-group-addon">$</span>
                <input
                  type="number"
                  className="form-input"
                  value={newTax.federalWithholding || ''}
                  onChange={e => setNewTax({ ...newTax, federalWithholding: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">State Withholding</label>
              <div className="input-group">
                <span className="input-group-addon">$</span>
                <input
                  type="number"
                  className="form-input"
                  value={newTax.stateWithholding || ''}
                  onChange={e => setNewTax({ ...newTax, stateWithholding: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Local/City Tax</label>
              <div className="input-group">
                <span className="input-group-addon">$</span>
                <input
                  type="number"
                  className="form-input"
                  value={newTax.localWithholding || ''}
                  onChange={e => setNewTax({ ...newTax, localWithholding: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Social Security</label>
              <div className="input-group">
                <span className="input-group-addon">$</span>
                <input
                  type="number"
                  className="form-input"
                  value={newTax.socialSecurity || ''}
                  onChange={e => setNewTax({ ...newTax, socialSecurity: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Medicare</label>
              <div className="input-group">
                <span className="input-group-addon">$</span>
                <input
                  type="number"
                  className="form-input"
                  value={newTax.medicare || ''}
                  onChange={e => setNewTax({ ...newTax, medicare: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
          </div>
          <button className="btn btn-primary mt-md" onClick={handleAdd}>
            Add Tax Snapshot
          </button>
        </div>
      </div>

      {/* Edit Tax Modal */}
      {editingTax && (
        <div className="modal-overlay" onClick={handleCancelEdit}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Tax Snapshot</h3>
              <button className="modal-close" onClick={handleCancelEdit}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="grid grid-cols-2 gap-md">
                <div className="form-group">
                  <label className="form-label">Effective Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.effectiveDate || ''}
                    onChange={e => setEditForm({ ...editForm, effectiveDate: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Frequency</label>
                  <select
                    className="form-select"
                    value={editForm.frequency || 'biweekly'}
                    onChange={e => setEditForm({ ...editForm, frequency: e.target.value as Frequency })}
                  >
                    {FREQUENCY_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Federal Withholding</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      value={editForm.federalWithholding ?? ''}
                      onChange={e => setEditForm({ ...editForm, federalWithholding: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">State Withholding</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      value={editForm.stateWithholding ?? ''}
                      onChange={e => setEditForm({ ...editForm, stateWithholding: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Local/City Tax</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      value={editForm.localWithholding ?? ''}
                      onChange={e => setEditForm({ ...editForm, localWithholding: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Social Security</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      value={editForm.socialSecurity ?? ''}
                      onChange={e => setEditForm({ ...editForm, socialSecurity: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Medicare</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      value={editForm.medicare ?? ''}
                      onChange={e => setEditForm({ ...editForm, medicare: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={handleCancelEdit}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// FIXED COSTS SECTION
// ============================================

function FixedCostsSection({ scenario, onUpdate }: SectionProps) {
  const [newCost, setNewCost] = useState<Partial<FixedCost>>({
    category: 'Housing',
    isRequired: true,
  });
  const [editingCost, setEditingCost] = useState<FixedCost | null>(null);
  const [editForm, setEditForm] = useState<Partial<FixedCost>>({});

  const CATEGORIES = ['Housing', 'Utilities', 'Insurance', 'Transportation', 'Subscriptions', 'Debt Payments', 'Other'];

  const handleAdd = () => {
    if (!newCost.name || !newCost.monthlyAmount) return;

    const cost: FixedCost = {
      id: uuidv4(),
      name: newCost.name,
      category: newCost.category || 'Other',
      monthlyAmount: Number(newCost.monthlyAmount),
      isRequired: newCost.isRequired ?? true,
      notes: newCost.notes,
    };

    onUpdate({ fixedCosts: [...scenario.fixedCosts, cost] });
    setNewCost({ category: 'Housing', isRequired: true });
  };

  const handleRemove = (id: string) => {
    onUpdate({ fixedCosts: scenario.fixedCosts.filter(c => c.id !== id) });
  };

  const handleEdit = (cost: FixedCost) => {
    setEditingCost(cost);
    setEditForm({ ...cost });
  };

  const handleSaveEdit = () => {
    if (!editingCost || !editForm.name) return;
    onUpdate({
      fixedCosts: scenario.fixedCosts.map(c =>
        c.id === editingCost.id ? { ...c, ...editForm } : c
      ),
    });
    setEditingCost(null);
    setEditForm({});
  };

  const handleCancelEdit = () => {
    setEditingCost(null);
    setEditForm({});
  };

  // Group by category
  const groupedCosts = scenario.fixedCosts.reduce((acc, cost) => {
    if (!acc[cost.category]) acc[cost.category] = [];
    acc[cost.category].push(cost);
    return acc;
  }, {} as Record<string, FixedCost[]>);

  return (
    <div className="card">
      <div className="card-header">
        <h2>🏠 Fixed Costs</h2>
        <p className="text-sm text-muted mt-sm">Monthly recurring expenses that don't change.</p>
      </div>
      <div className="card-body">
        {Object.keys(groupedCosts).length > 0 && (
          <div className="mb-lg">
            {Object.entries(groupedCosts).map(([category, costs]) => (
              <div key={category} className="mb-md">
                <h4 className="text-sm font-semibold text-muted mb-sm">{category}</h4>
                {costs.map(cost => (
                  <div key={cost.id} className="flex items-center justify-between p-md border rounded-md mb-sm">
                    <div>
                      <div className="font-medium">{cost.name}</div>
                      <div className="text-sm text-muted">
                        {formatCurrency(cost.monthlyAmount)}/month
                      </div>
                    </div>
                    <div className="flex gap-sm">
                      <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(cost)}>
                        Edit
                      </button>
                      <button className="btn btn-ghost btn-sm text-error" onClick={() => handleRemove(cost.id)}>
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        <div className="border rounded-lg p-lg bg-gray-50">
          <h4 className="mb-md">Add Fixed Cost</h4>
          <div className="grid grid-cols-2 gap-md">
            <div className="form-group">
              <label className="form-label">Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., Rent, Electric Bill"
                value={newCost.name || ''}
                onChange={e => setNewCost({ ...newCost, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                className="form-select"
                value={newCost.category}
                onChange={e => setNewCost({ ...newCost, category: e.target.value })}
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Monthly Amount</label>
              <div className="input-group">
                <span className="input-group-addon">$</span>
                <input
                  type="number"
                  className="form-input"
                  placeholder="0.00"
                  value={newCost.monthlyAmount || ''}
                  onChange={e => setNewCost({ ...newCost, monthlyAmount: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes (optional)</label>
              <input
                type="text"
                className="form-input"
                placeholder="Any additional notes"
                value={newCost.notes || ''}
                onChange={e => setNewCost({ ...newCost, notes: e.target.value })}
              />
            </div>
          </div>
          <button
            className="btn btn-primary mt-md"
            onClick={handleAdd}
            disabled={!newCost.name || !newCost.monthlyAmount}
          >
            Add Fixed Cost
          </button>
        </div>
      </div>

      {/* Edit Fixed Cost Modal */}
      {editingCost && (
        <div className="modal-overlay" onClick={handleCancelEdit}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Fixed Cost</h3>
              <button className="modal-close" onClick={handleCancelEdit}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={editForm.category || 'Other'}
                  onChange={e => setEditForm({ ...editForm, category: e.target.value })}
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Monthly Amount</label>
                <div className="input-group">
                  <span className="input-group-addon">$</span>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.monthlyAmount ?? ''}
                    onChange={e => setEditForm({ ...editForm, monthlyAmount: parseFloat(e.target.value) || 0 })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes (optional)</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.notes || ''}
                  onChange={e => setEditForm({ ...editForm, notes: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={handleCancelEdit}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// INVESTMENTS SECTION
// ============================================

function InvestmentsSection({ scenario, onUpdate }: SectionProps) {
  const [newRetirement, setNewRetirement] = useState<Partial<RetirementAccount>>({
    accountType: '401k',
    targetPercentOfLimit: 99,
    annualLimit: 23000,
  });
  const [newTaxable, setNewTaxable] = useState<Partial<TaxableInvestment>>({});
  const [editingRetirement, setEditingRetirement] = useState<RetirementAccount | null>(null);
  const [editRetirementForm, setEditRetirementForm] = useState<Partial<RetirementAccount>>({});
  const [editingTaxable, setEditingTaxable] = useState<TaxableInvestment | null>(null);
  const [editTaxableForm, setEditTaxableForm] = useState<Partial<TaxableInvestment>>({});

  const ACCOUNT_TYPES = [
    { value: '401k', label: '401(k)' },
    { value: '403b', label: '403(b)' },
    { value: 'roth-401k', label: 'Roth 401(k)' },
    { value: 'traditional-ira', label: 'Traditional IRA' },
    { value: 'roth-ira', label: 'Roth IRA' },
    { value: 'hsa', label: 'HSA' },
    { value: 'other', label: 'Other' },
  ];

  const handleAddRetirement = () => {
    if (!newRetirement.name) return;

    const account: RetirementAccount = {
      id: uuidv4(),
      name: newRetirement.name,
      accountType: newRetirement.accountType as any || '401k',
      contributionPercentage: Number(newRetirement.contributionPercentage) || 0,
      employerMatchPercentage: newRetirement.employerMatchPercentage ? Number(newRetirement.employerMatchPercentage) : undefined,
      employerMatchLimit: newRetirement.employerMatchLimit ? Number(newRetirement.employerMatchLimit) : undefined,
      annualLimit: Number(newRetirement.annualLimit) || 23000,
      targetPercentOfLimit: Number(newRetirement.targetPercentOfLimit) || 99,
      currentBalance: Number(newRetirement.currentBalance) || 0,
    };

    onUpdate({ retirementAccounts: [...scenario.retirementAccounts, account] });
    setNewRetirement({ accountType: '401k', targetPercentOfLimit: 99, annualLimit: 23000 });
  };

  const handleAddTaxable = () => {
    if (!newTaxable.name) return;

    const investment: TaxableInvestment = {
      id: uuidv4(),
      name: newTaxable.name,
      monthlyContribution: Number(newTaxable.monthlyContribution) || 0,
      currentBalance: Number(newTaxable.currentBalance) || 0,
      accountProvider: newTaxable.accountProvider,
    };

    onUpdate({ taxableInvestments: [...scenario.taxableInvestments, investment] });
    setNewTaxable({});
  };

  const handleRemoveRetirement = (id: string) => {
    onUpdate({ retirementAccounts: scenario.retirementAccounts.filter(a => a.id !== id) });
  };

  const handleRemoveTaxable = (id: string) => {
    onUpdate({ taxableInvestments: scenario.taxableInvestments.filter(i => i.id !== id) });
  };

  const handleEditRetirement = (account: RetirementAccount) => {
    setEditingRetirement(account);
    setEditRetirementForm({ ...account });
  };

  const handleSaveRetirementEdit = () => {
    if (!editingRetirement || !editRetirementForm.name) return;
    onUpdate({
      retirementAccounts: scenario.retirementAccounts.map(a =>
        a.id === editingRetirement.id ? { ...a, ...editRetirementForm } : a
      ),
    });
    setEditingRetirement(null);
    setEditRetirementForm({});
  };

  const handleCancelRetirementEdit = () => {
    setEditingRetirement(null);
    setEditRetirementForm({});
  };

  const handleEditTaxable = (inv: TaxableInvestment) => {
    setEditingTaxable(inv);
    setEditTaxableForm({ ...inv });
  };

  const handleSaveTaxableEdit = () => {
    if (!editingTaxable || !editTaxableForm.name) return;
    onUpdate({
      taxableInvestments: scenario.taxableInvestments.map(i =>
        i.id === editingTaxable.id ? { ...i, ...editTaxableForm } : i
      ),
    });
    setEditingTaxable(null);
    setEditTaxableForm({});
  };

  const handleCancelTaxableEdit = () => {
    setEditingTaxable(null);
    setEditTaxableForm({});
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2>📈 Investment Accounts</h2>
        <p className="text-sm text-muted mt-sm">Retirement accounts and taxable brokerage contributions.</p>
      </div>
      <div className="card-body">
        {/* Retirement Accounts */}
        <h3 className="mb-md">Retirement Accounts</h3>
        {scenario.retirementAccounts.length > 0 && (
          <div className="mb-lg">
            {scenario.retirementAccounts.map(account => (
              <div key={account.id} className="flex items-center justify-between p-md border rounded-md mb-sm">
                <div>
                  <div className="font-medium">{account.name}</div>
                  <div className="text-sm text-muted">
                    {account.contributionPercentage}% of gross | {account.accountType.toUpperCase()}
                    {account.employerMatchPercentage && ` | ${account.employerMatchPercentage}% match`}
                  </div>
                  <div className="text-xs text-muted">
                    Target: {account.targetPercentOfLimit}% of ${account.annualLimit.toLocaleString()} limit
                  </div>
                </div>
                <div className="flex gap-sm">
                  <button className="btn btn-ghost btn-sm" onClick={() => handleEditRetirement(account)}>
                    Edit
                  </button>
                  <button className="btn btn-ghost btn-sm text-error" onClick={() => handleRemoveRetirement(account.id)}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="border rounded-lg p-lg bg-gray-50 mb-xl">
          <h4 className="mb-md">Add Retirement Account</h4>
          <div className="grid grid-cols-2 gap-md">
            <div className="form-group">
              <label className="form-label">Account Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., Company 401(k)"
                value={newRetirement.name || ''}
                onChange={e => setNewRetirement({ ...newRetirement, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Account Type</label>
              <select
                className="form-select"
                value={newRetirement.accountType}
                onChange={e => setNewRetirement({ ...newRetirement, accountType: e.target.value as any })}
              >
                {ACCOUNT_TYPES.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Contribution % of Gross</label>
              <div className="input-group">
                <input
                  type="number"
                  className="form-input"
                  placeholder="10"
                  value={newRetirement.contributionPercentage ?? ''}
                  onChange={e => setNewRetirement({ ...newRetirement, contributionPercentage: e.target.value === '' ? 0 : parseFloat(e.target.value) })}
                />
                <span className="input-group-addon">%</span>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Annual Limit (IRS)</label>
              <div className="input-group">
                <span className="input-group-addon">$</span>
                <input
                  type="number"
                  className="form-input"
                  value={newRetirement.annualLimit || 23000}
                  onChange={e => setNewRetirement({ ...newRetirement, annualLimit: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Employer Match %</label>
              <div className="input-group">
                <input
                  type="number"
                  className="form-input"
                  placeholder="e.g., 50"
                  value={newRetirement.employerMatchPercentage || ''}
                  onChange={e => setNewRetirement({ ...newRetirement, employerMatchPercentage: parseFloat(e.target.value) || 0 })}
                />
                <span className="input-group-addon">%</span>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Match Limit (% of salary)</label>
              <div className="input-group">
                <input
                  type="number"
                  className="form-input"
                  placeholder="e.g., 6"
                  value={newRetirement.employerMatchLimit || ''}
                  onChange={e => setNewRetirement({ ...newRetirement, employerMatchLimit: parseFloat(e.target.value) || 0 })}
                />
                <span className="input-group-addon">%</span>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Target % of Limit</label>
              <div className="input-group">
                <input
                  type="number"
                  className="form-input"
                  value={newRetirement.targetPercentOfLimit || 99}
                  onChange={e => setNewRetirement({ ...newRetirement, targetPercentOfLimit: parseFloat(e.target.value) || 99 })}
                />
                <span className="input-group-addon">%</span>
              </div>
              <p className="form-hint">Aim to contribute this % of the annual limit (e.g., 99% to avoid overspend)</p>
            </div>
            <div className="form-group">
              <label className="form-label">Current Balance</label>
              <div className="input-group">
                <span className="input-group-addon">$</span>
                <input
                  type="number"
                  className="form-input"
                  placeholder="0"
                  value={newRetirement.currentBalance || ''}
                  onChange={e => setNewRetirement({ ...newRetirement, currentBalance: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
          </div>
          <button
            className="btn btn-primary mt-md"
            onClick={handleAddRetirement}
            disabled={!newRetirement.name}
          >
            Add Retirement Account
          </button>
        </div>

        {/* Taxable Investments */}
        <h3 className="mb-md">Taxable Investment Accounts</h3>
        {scenario.taxableInvestments.length > 0 && (
          <div className="mb-lg">
            {scenario.taxableInvestments.map(inv => (
              <div key={inv.id} className="flex items-center justify-between p-md border rounded-md mb-sm">
                <div>
                  <div className="font-medium">{inv.name}</div>
                  <div className="text-sm text-muted">
                    {formatCurrency(inv.monthlyContribution)}/month
                    {inv.accountProvider && ` | ${inv.accountProvider}`}
                  </div>
                </div>
                <div className="flex gap-sm">
                  <button className="btn btn-ghost btn-sm" onClick={() => handleEditTaxable(inv)}>
                    Edit
                  </button>
                  <button className="btn btn-ghost btn-sm text-error" onClick={() => handleRemoveTaxable(inv.id)}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="border rounded-lg p-lg bg-gray-50">
          <h4 className="mb-md">Add Taxable Investment</h4>
          <div className="grid grid-cols-2 gap-md">
            <div className="form-group">
              <label className="form-label">Account Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., Fidelity Brokerage"
                value={newTaxable.name || ''}
                onChange={e => setNewTaxable({ ...newTaxable, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Provider (optional)</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., Fidelity, Vanguard"
                value={newTaxable.accountProvider || ''}
                onChange={e => setNewTaxable({ ...newTaxable, accountProvider: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Monthly Contribution</label>
              <div className="input-group">
                <span className="input-group-addon">$</span>
                <input
                  type="number"
                  className="form-input"
                  placeholder="0"
                  value={newTaxable.monthlyContribution ?? ''}
                  onChange={e => setNewTaxable({ ...newTaxable, monthlyContribution: e.target.value === '' ? 0 : parseFloat(e.target.value) })}
                />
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
                  value={newTaxable.currentBalance || ''}
                  onChange={e => setNewTaxable({ ...newTaxable, currentBalance: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
          </div>
          <button
            className="btn btn-primary mt-md"
            onClick={handleAddTaxable}
            disabled={!newTaxable.name}
          >
            Add Taxable Investment
          </button>
        </div>
      </div>

      {/* Edit Retirement Account Modal */}
      {editingRetirement && (
        <div className="modal-overlay" onClick={handleCancelRetirementEdit}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Retirement Account</h3>
              <button className="modal-close" onClick={handleCancelRetirementEdit}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="grid grid-cols-2 gap-md">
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
                    {ACCOUNT_TYPES.map(type => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Contribution % of Gross</label>
                  <div className="input-group">
                    <input
                      type="number"
                      className="form-input"
                      value={editRetirementForm.contributionPercentage ?? ''}
                      onChange={e => setEditRetirementForm({ ...editRetirementForm, contributionPercentage: parseFloat(e.target.value) || 0 })}
                    />
                    <span className="input-group-addon">%</span>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Annual Limit (IRS)</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      value={editRetirementForm.annualLimit ?? ''}
                      onChange={e => setEditRetirementForm({ ...editRetirementForm, annualLimit: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Employer Match %</label>
                  <div className="input-group">
                    <input
                      type="number"
                      className="form-input"
                      value={editRetirementForm.employerMatchPercentage ?? ''}
                      onChange={e => setEditRetirementForm({ ...editRetirementForm, employerMatchPercentage: parseFloat(e.target.value) || 0 })}
                    />
                    <span className="input-group-addon">%</span>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Match Limit (% of salary)</label>
                  <div className="input-group">
                    <input
                      type="number"
                      className="form-input"
                      value={editRetirementForm.employerMatchLimit ?? ''}
                      onChange={e => setEditRetirementForm({ ...editRetirementForm, employerMatchLimit: parseFloat(e.target.value) || 0 })}
                    />
                    <span className="input-group-addon">%</span>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Target % of Limit</label>
                  <div className="input-group">
                    <input
                      type="number"
                      className="form-input"
                      value={editRetirementForm.targetPercentOfLimit ?? ''}
                      onChange={e => setEditRetirementForm({ ...editRetirementForm, targetPercentOfLimit: parseFloat(e.target.value) || 0 })}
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
                      value={editRetirementForm.currentBalance ?? ''}
                      onChange={e => setEditRetirementForm({ ...editRetirementForm, currentBalance: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={handleCancelRetirementEdit}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveRetirementEdit}>Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Taxable Investment Modal */}
      {editingTaxable && (
        <div className="modal-overlay" onClick={handleCancelTaxableEdit}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Taxable Investment</h3>
              <button className="modal-close" onClick={handleCancelTaxableEdit}>&times;</button>
            </div>
            <div className="modal-body">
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
                <label className="form-label">Provider (optional)</label>
                <input
                  type="text"
                  className="form-input"
                  value={editTaxableForm.accountProvider || ''}
                  onChange={e => setEditTaxableForm({ ...editTaxableForm, accountProvider: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Monthly Contribution</label>
                <div className="input-group">
                  <span className="input-group-addon">$</span>
                  <input
                    type="number"
                    className="form-input"
                    value={editTaxableForm.monthlyContribution ?? ''}
                    onChange={e => setEditTaxableForm({ ...editTaxableForm, monthlyContribution: parseFloat(e.target.value) || 0 })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Current Balance</label>
                <div className="input-group">
                  <span className="input-group-addon">$</span>
                  <input
                    type="number"
                    className="form-input"
                    value={editTaxableForm.currentBalance ?? ''}
                    onChange={e => setEditTaxableForm({ ...editTaxableForm, currentBalance: parseFloat(e.target.value) || 0 })}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={handleCancelTaxableEdit}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveTaxableEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// SAVINGS SECTION
// ============================================

function SavingsSection({ scenario, onUpdate }: SectionProps) {
  const [newSavings, setNewSavings] = useState<Partial<SavingsAccount>>({
    accountType: 'hysa',
  });
  const [editingSavings, setEditingSavings] = useState<SavingsAccount | null>(null);
  const [editForm, setEditForm] = useState<Partial<SavingsAccount>>({});

  const SAVINGS_TYPES = [
    { value: 'hysa', label: 'High-Yield Savings' },
    { value: 'money-market', label: 'Money Market' },
    { value: 'cd', label: 'Certificate of Deposit' },
    { value: 'other', label: 'Other' },
  ];

  const handleAdd = () => {
    if (!newSavings.name) return;

    const account: SavingsAccount = {
      id: uuidv4(),
      name: newSavings.name,
      accountType: newSavings.accountType as any || 'hysa',
      monthlyContribution: Number(newSavings.monthlyContribution) || 0,
      currentBalance: Number(newSavings.currentBalance) || 0,
      apy: newSavings.apy ? Number(newSavings.apy) : undefined,
      minimumBalance: newSavings.minimumBalance ? Number(newSavings.minimumBalance) : undefined,
    };

    onUpdate({ savingsAccounts: [...scenario.savingsAccounts, account] });
    setNewSavings({ accountType: 'hysa' });
  };

  const handleRemove = (id: string) => {
    onUpdate({ savingsAccounts: scenario.savingsAccounts.filter(a => a.id !== id) });
  };

  const handleEdit = (account: SavingsAccount) => {
    setEditingSavings(account);
    setEditForm({ ...account });
  };

  const handleSaveEdit = () => {
    if (!editingSavings || !editForm.name) return;
    onUpdate({
      savingsAccounts: scenario.savingsAccounts.map(a =>
        a.id === editingSavings.id ? { ...a, ...editForm } : a
      ),
    });
    setEditingSavings(null);
    setEditForm({});
  };

  const handleCancelEdit = () => {
    setEditingSavings(null);
    setEditForm({});
  };

  return (
    <div className="card">
      <div className="card-header">
        <h2>💵 Savings Accounts</h2>
        <p className="text-sm text-muted mt-sm">HYSA, money market, and other savings goals.</p>
      </div>
      <div className="card-body">
        {scenario.savingsAccounts.length > 0 && (
          <div className="mb-lg">
            {scenario.savingsAccounts.map(account => (
              <div key={account.id} className="flex items-center justify-between p-md border rounded-md mb-sm">
                <div>
                  <div className="font-medium">{account.name}</div>
                  <div className="text-sm text-muted">
                    {formatCurrency(account.monthlyContribution)}/month | {account.accountType.toUpperCase()}
                    {account.apy && ` | ${account.apy}% APY`}
                  </div>
                </div>
                <div className="flex gap-sm">
                  <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(account)}>
                    Edit
                  </button>
                  <button className="btn btn-ghost btn-sm text-error" onClick={() => handleRemove(account.id)}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="border rounded-lg p-lg bg-gray-50">
          <h4 className="mb-md">Add Savings Account</h4>
          <div className="grid grid-cols-2 gap-md">
            <div className="form-group">
              <label className="form-label">Account Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g., Vacation Fund"
                value={newSavings.name || ''}
                onChange={e => setNewSavings({ ...newSavings, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Account Type</label>
              <select
                className="form-select"
                value={newSavings.accountType}
                onChange={e => setNewSavings({ ...newSavings, accountType: e.target.value as any })}
              >
                {SAVINGS_TYPES.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Monthly Contribution</label>
              <div className="input-group">
                <span className="input-group-addon">$</span>
                <input
                  type="number"
                  className="form-input"
                  placeholder="0"
                  value={newSavings.monthlyContribution ?? ''}
                  onChange={e => setNewSavings({ ...newSavings, monthlyContribution: e.target.value === '' ? 0 : parseFloat(e.target.value) })}
                />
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
                  value={newSavings.currentBalance || ''}
                  onChange={e => setNewSavings({ ...newSavings, currentBalance: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">APY (optional)</label>
              <div className="input-group">
                <input
                  type="number"
                  className="form-input"
                  placeholder="4.5"
                  step="0.01"
                  value={newSavings.apy || ''}
                  onChange={e => setNewSavings({ ...newSavings, apy: parseFloat(e.target.value) || 0 })}
                />
                <span className="input-group-addon">%</span>
              </div>
            </div>
          </div>
          <button
            className="btn btn-primary mt-md"
            onClick={handleAdd}
            disabled={!newSavings.name}
          >
            Add Savings Account
          </button>
        </div>
      </div>

      {/* Edit Savings Account Modal */}
      {editingSavings && (
        <div className="modal-overlay" onClick={handleCancelEdit}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit Savings Account</h3>
              <button className="modal-close" onClick={handleCancelEdit}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Account Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Account Type</label>
                <select
                  className="form-select"
                  value={editForm.accountType || 'hysa'}
                  onChange={e => setEditForm({ ...editForm, accountType: e.target.value as any })}
                >
                  {SAVINGS_TYPES.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Monthly Contribution</label>
                <div className="input-group">
                  <span className="input-group-addon">$</span>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.monthlyContribution ?? ''}
                    onChange={e => setEditForm({ ...editForm, monthlyContribution: parseFloat(e.target.value) || 0 })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Current Balance</label>
                <div className="input-group">
                  <span className="input-group-addon">$</span>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.currentBalance ?? ''}
                    onChange={e => setEditForm({ ...editForm, currentBalance: parseFloat(e.target.value) || 0 })}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">APY (optional)</label>
                <div className="input-group">
                  <input
                    type="number"
                    className="form-input"
                    step="0.01"
                    value={editForm.apy ?? ''}
                    onChange={e => setEditForm({ ...editForm, apy: parseFloat(e.target.value) || 0 })}
                  />
                  <span className="input-group-addon">%</span>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={handleCancelEdit}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================
// EMERGENCY FUND SECTION
// ============================================

function EmergencyFundSection({ scenario, onUpdate }: SectionProps) {
  const ef = scenario.emergencyFund;

  const handleUpdate = (updates: Partial<typeof ef>) => {
    onUpdate({ emergencyFund: { ...ef, ...updates } });
  };

  const progress = ef.targetAmount > 0 ? (ef.currentBalance / ef.targetAmount) * 100 : 0;

  return (
    <div className="card">
      <div className="card-header">
        <h2>🛡️ Emergency Fund</h2>
        <p className="text-sm text-muted mt-sm">Configure your emergency fund target and contribution.</p>
      </div>
      <div className="card-body">
        {/* Progress */}
        <div className="mb-xl">
          <div className="flex justify-between mb-sm">
            <span className="font-medium">Progress to Target</span>
            <span className="font-mono">{formatCurrency(ef.currentBalance)} / {formatCurrency(ef.targetAmount)}</span>
          </div>
          <div className="progress">
            <div
              className={`progress-bar ${progress >= 100 ? 'success' : progress >= 50 ? 'warning' : 'error'}`}
              style={{ width: `${Math.min(100, progress)}%` }}
            />
          </div>
          <div className="text-sm text-muted mt-xs text-right">
            {progress.toFixed(1)}% complete
          </div>
        </div>

        <div className="grid grid-cols-2 gap-md">
          <div className="form-group">
            <label className="form-label">Target Amount</label>
            <div className="input-group">
              <span className="input-group-addon">$</span>
              <input
                type="number"
                className="form-input"
                value={ef.targetAmount || ''}
                onChange={e => handleUpdate({ targetAmount: parseFloat(e.target.value) || 0 })}
              />
            </div>
            <p className="form-hint">Recommended: 3-6 months of expenses</p>
          </div>
          <div className="form-group">
            <label className="form-label">Current Balance</label>
            <div className="input-group">
              <span className="input-group-addon">$</span>
              <input
                type="number"
                className="form-input"
                value={ef.currentBalance || ''}
                onChange={e => handleUpdate({ currentBalance: parseFloat(e.target.value) || 0 })}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Monthly Contribution</label>
            <div className="input-group">
              <span className="input-group-addon">$</span>
              <input
                type="number"
                className="form-input"
                value={ef.monthlyContribution ?? ''}
                onChange={e => handleUpdate({ monthlyContribution: e.target.value === '' ? 0 : parseFloat(e.target.value) })}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">When Target is Met</label>
            <select
              className="form-select"
              value={ef.redirectWhenTargetMet ? 'redirect' : 'continue'}
              onChange={e => handleUpdate({ redirectWhenTargetMet: e.target.value === 'redirect' })}
            >
              <option value="redirect">Redirect to investments/savings</option>
              <option value="continue">Continue contributing</option>
            </select>
            <p className="form-hint">
              {ef.redirectWhenTargetMet
                ? 'When your target is met, contributions will be redirected.'
                : 'Contributions will continue even after target is met.'}
            </p>
          </div>
        </div>

        {ef.currentBalance >= ef.targetAmount && ef.targetAmount > 0 && (
          <div className="alert alert-success mt-lg">
            ✅ Congratulations! You've reached your emergency fund target.
            {ef.redirectWhenTargetMet && ' Your contributions are being redirected.'}
          </div>
        )}
      </div>
    </div>
  );
}
