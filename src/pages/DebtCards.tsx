import { useState } from 'react';
import { useAppStore } from '../store';
import { formatCurrency, formatPercent } from '../utils/calculations';
import { Debt, CreditCard } from '../types';
import { v4 as uuidv4 } from 'uuid';

const DEBT_TYPES = [
  { value: 'credit-card', label: 'Credit Card' },
  { value: 'student-loan', label: 'Student Loan' },
  { value: 'auto-loan', label: 'Auto Loan' },
  { value: 'mortgage', label: 'Mortgage' },
  { value: 'personal-loan', label: 'Personal Loan' },
  { value: 'other', label: 'Other' },
];

export default function DebtCards() {
  const { getActiveScenario, updateScenario } = useAppStore();
  const scenario = getActiveScenario();
  const [activeTab, setActiveTab] = useState<'debt' | 'cards'>('debt');
  const [newDebt, setNewDebt] = useState<Partial<Debt>>({ type: 'credit-card' });
  const [newCard, setNewCard] = useState<Partial<CreditCard>>({ utilizationTarget: 30 });

  // Edit state
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [editingCard, setEditingCard] = useState<CreditCard | null>(null);
  const [editDebtForm, setEditDebtForm] = useState<Partial<Debt>>({});
  const [editCardForm, setEditCardForm] = useState<Partial<CreditCard>>({});
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  if (!scenario) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">💳</div>
        <h2 className="empty-state-title">No Scenario Selected</h2>
        <p className="empty-state-description">Please select or create a scenario to view debt and cards.</p>
      </div>
    );
  }

  // Calculate totals
  const totalDebt = scenario.debts.reduce((sum, d) => sum + d.currentBalance, 0);
  const totalMinPayments = scenario.debts.reduce((sum, d) => sum + d.minimumPayment, 0);
  const totalCardBalance = scenario.creditCards.reduce((sum, c) => sum + c.currentBalance, 0);
  const totalCreditLimit = scenario.creditCards.reduce((sum, c) => sum + c.creditLimit, 0);
  const overallUtilization = totalCreditLimit > 0 ? (totalCardBalance / totalCreditLimit) * 100 : 0;

  // Validation
  const validateDebt = (debt: Partial<Debt>): string[] => {
    const errors: string[] = [];
    if ((debt.currentBalance ?? 0) < 0) errors.push('Balance cannot be negative');
    if ((debt.apr ?? 0) < 0 || (debt.apr ?? 0) > 100) errors.push('APR must be between 0 and 100');
    if ((debt.minimumPayment ?? 0) < 0) errors.push('Minimum payment cannot be negative');
    if ((debt.monthlyPayment ?? 0) < 0) errors.push('Monthly payment cannot be negative');
    return errors;
  };

  const validateCard = (card: Partial<CreditCard>): string[] => {
    const errors: string[] = [];
    if ((card.currentBalance ?? 0) < 0) errors.push('Balance cannot be negative');
    if ((card.creditLimit ?? 0) <= 0) errors.push('Credit limit must be greater than 0');
    if ((card.apr ?? 0) < 0 || (card.apr ?? 0) > 100) errors.push('APR must be between 0 and 100');
    if ((card.utilizationTarget ?? 0) < 0 || (card.utilizationTarget ?? 0) > 100) errors.push('Utilization target must be between 0 and 100');
    return errors;
  };

  // Debt handlers
  const handleAddDebt = () => {
    if (!newDebt.name) return;
    const errors = validateDebt(newDebt);
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    const debt: Debt = {
      id: uuidv4(),
      name: newDebt.name,
      type: newDebt.type as any || 'other',
      principal: Number(newDebt.principal) || 0,
      currentBalance: Number(newDebt.currentBalance) || 0,
      apr: Number(newDebt.apr) || 0,
      minimumPayment: Number(newDebt.minimumPayment) || 0,
      monthlyPayment: Number(newDebt.monthlyPayment) || Number(newDebt.minimumPayment) || 0,
      dueDate: newDebt.dueDate ? Number(newDebt.dueDate) : undefined,
    };

    updateScenario(scenario.id, { debts: [...scenario.debts, debt] });
    setNewDebt({ type: 'credit-card' });
    setValidationErrors([]);
  };

  const handleRemoveDebt = (id: string) => {
    updateScenario(scenario.id, { debts: scenario.debts.filter(d => d.id !== id) });
  };

  const handleEditDebt = (debt: Debt) => {
    setEditingDebt(debt);
    setEditDebtForm({ ...debt });
    setValidationErrors([]);
  };

  const handleSaveDebt = () => {
    if (!editingDebt) return;
    const errors = validateDebt(editDebtForm);
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    const updatedDebt: Debt = {
      ...editingDebt,
      name: editDebtForm.name || editingDebt.name,
      type: editDebtForm.type || editingDebt.type,
      principal: Number(editDebtForm.principal) || 0,
      currentBalance: Number(editDebtForm.currentBalance) || 0,
      apr: Number(editDebtForm.apr) || 0,
      minimumPayment: Number(editDebtForm.minimumPayment) || 0,
      monthlyPayment: Number(editDebtForm.monthlyPayment) || 0,
      dueDate: editDebtForm.dueDate ? Number(editDebtForm.dueDate) : undefined,
    };

    updateScenario(scenario.id, {
      debts: scenario.debts.map(d => d.id === editingDebt.id ? updatedDebt : d)
    });
    setEditingDebt(null);
    setEditDebtForm({});
    setValidationErrors([]);
  };

  const handleCancelDebtEdit = () => {
    setEditingDebt(null);
    setEditDebtForm({});
    setValidationErrors([]);
  };

  // Card handlers
  const handleAddCard = () => {
    if (!newCard.name) return;
    const errors = validateCard(newCard);
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    const card: CreditCard = {
      id: uuidv4(),
      name: newCard.name,
      creditLimit: Number(newCard.creditLimit) || 0,
      currentBalance: Number(newCard.currentBalance) || 0,
      apr: Number(newCard.apr) || 0,
      minimumPayment: Number(newCard.minimumPayment) || 0,
      annualFee: Number(newCard.annualFee) || 0,
      rewardsType: newCard.rewardsType,
      rewardsRate: newCard.rewardsRate,
      utilizationTarget: Number(newCard.utilizationTarget) || 30,
      dueDate: newCard.dueDate ? Number(newCard.dueDate) : undefined,
    };

    updateScenario(scenario.id, { creditCards: [...scenario.creditCards, card] });
    setNewCard({ utilizationTarget: 30 });
    setValidationErrors([]);
  };

  const handleRemoveCard = (id: string) => {
    updateScenario(scenario.id, { creditCards: scenario.creditCards.filter(c => c.id !== id) });
  };

  const handleEditCard = (card: CreditCard) => {
    setEditingCard(card);
    setEditCardForm({ ...card });
    setValidationErrors([]);
  };

  const handleSaveCard = () => {
    if (!editingCard) return;
    const errors = validateCard(editCardForm);
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    const updatedCard: CreditCard = {
      ...editingCard,
      name: editCardForm.name || editingCard.name,
      creditLimit: Number(editCardForm.creditLimit) || 0,
      currentBalance: Number(editCardForm.currentBalance) || 0,
      apr: Number(editCardForm.apr) || 0,
      minimumPayment: Number(editCardForm.minimumPayment) || 0,
      annualFee: Number(editCardForm.annualFee) || 0,
      rewardsType: editCardForm.rewardsType,
      rewardsRate: editCardForm.rewardsRate,
      utilizationTarget: Number(editCardForm.utilizationTarget) || 30,
      dueDate: editCardForm.dueDate ? Number(editCardForm.dueDate) : undefined,
    };

    updateScenario(scenario.id, {
      creditCards: scenario.creditCards.map(c => c.id === editingCard.id ? updatedCard : c)
    });
    setEditingCard(null);
    setEditCardForm({});
    setValidationErrors([]);
  };

  const handleCancelCardEdit = () => {
    setEditingCard(null);
    setEditCardForm({});
    setValidationErrors([]);
  };

  return (
    <div>
      <header className="mb-xl">
        <h1>Debt & Credit Cards</h1>
        <p className="text-muted">{scenario.name}</p>
      </header>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-md mb-xl">
        <div className="card stat-card">
          <div className="stat-label">Total Debt</div>
          <div className="stat-value negative">{formatCurrency(totalDebt)}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Monthly Minimum</div>
          <div className="stat-value">{formatCurrency(totalMinPayments)}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Credit Card Balance</div>
          <div className="stat-value">{formatCurrency(totalCardBalance)}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Credit Utilization</div>
          <div className={`stat-value ${overallUtilization > 30 ? 'negative' : 'positive'}`}>
            {formatPercent(overallUtilization)}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs mb-lg">
        <button
          className={`tab ${activeTab === 'debt' ? 'active' : ''}`}
          onClick={() => setActiveTab('debt')}
        >
          Debts ({scenario.debts.length})
        </button>
        <button
          className={`tab ${activeTab === 'cards' ? 'active' : ''}`}
          onClick={() => setActiveTab('cards')}
        >
          Credit Cards ({scenario.creditCards.length})
        </button>
      </div>

      {/* Debt Tab */}
      {activeTab === 'debt' && (
        <div className="card">
          <div className="card-header">
            <h2>Debt Overview</h2>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {scenario.debts.length > 0 ? (
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th className="table-currency">Balance</th>
                    <th>APR</th>
                    <th className="table-currency">Min Payment</th>
                    <th className="table-currency">Monthly Payment</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {scenario.debts.map(debt => (
                    <tr key={debt.id}>
                      <td>{debt.name}</td>
                      <td className="text-muted">
                        {DEBT_TYPES.find(t => t.value === debt.type)?.label || debt.type}
                      </td>
                      <td className="table-currency">{formatCurrency(debt.currentBalance)}</td>
                      <td>{formatPercent(debt.apr)}</td>
                      <td className="table-currency">{formatCurrency(debt.minimumPayment)}</td>
                      <td className="table-currency">
                        {formatCurrency(debt.monthlyPayment)}
                        {debt.monthlyPayment > debt.minimumPayment && (
                          <span className="badge badge-success" style={{ marginLeft: '0.5rem' }}>
                            +{formatCurrency(debt.monthlyPayment - debt.minimumPayment)}
                          </span>
                        )}
                      </td>
                      <td>
                        <div className="flex gap-xs">
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleEditDebt(debt)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-ghost btn-sm text-error"
                            onClick={() => handleRemoveDebt(debt.id)}
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  <tr style={{ fontWeight: 600, backgroundColor: 'var(--color-gray-50)' }}>
                    <td colSpan={2}>Total</td>
                    <td className="table-currency">{formatCurrency(totalDebt)}</td>
                    <td>-</td>
                    <td className="table-currency">{formatCurrency(totalMinPayments)}</td>
                    <td className="table-currency">
                      {formatCurrency(scenario.debts.reduce((sum, d) => sum + d.monthlyPayment, 0))}
                    </td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">🎉</div>
                <h3 className="empty-state-title">No Debt</h3>
                <p className="empty-state-description">You haven't added any debts yet.</p>
              </div>
            )}

            {/* Add Debt Form */}
            <div className="p-lg border-t">
              <h4 className="mb-md">Add Debt</h4>
              <div className="grid grid-cols-3 gap-md">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., Student Loan"
                    value={newDebt.name || ''}
                    onChange={e => setNewDebt({ ...newDebt, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select
                    className="form-select"
                    value={newDebt.type}
                    onChange={e => setNewDebt({ ...newDebt, type: e.target.value as any })}
                  >
                    {DEBT_TYPES.map(type => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Current Balance</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      value={newDebt.currentBalance || ''}
                      onChange={e => setNewDebt({ ...newDebt, currentBalance: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">APR</label>
                  <div className="input-group">
                    <input
                      type="number"
                      className="form-input"
                      step="0.01"
                      value={newDebt.apr || ''}
                      onChange={e => setNewDebt({ ...newDebt, apr: parseFloat(e.target.value) || 0 })}
                    />
                    <span className="input-group-addon">%</span>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Minimum Payment</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      value={newDebt.minimumPayment || ''}
                      onChange={e => setNewDebt({ ...newDebt, minimumPayment: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Monthly Payment</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      value={newDebt.monthlyPayment || ''}
                      onChange={e => setNewDebt({ ...newDebt, monthlyPayment: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              </div>
              <button
                className="btn btn-primary mt-md"
                onClick={handleAddDebt}
                disabled={!newDebt.name}
              >
                Add Debt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Credit Cards Tab */}
      {activeTab === 'cards' && (
        <div className="card">
          <div className="card-header">
            <h2>Credit Cards</h2>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {scenario.creditCards.length > 0 ? (
              <table className="table">
                <thead>
                  <tr>
                    <th>Card</th>
                    <th className="table-currency">Balance</th>
                    <th className="table-currency">Limit</th>
                    <th>Utilization</th>
                    <th>APR</th>
                    <th>Rewards</th>
                    <th className="table-currency">Annual Fee</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {scenario.creditCards.map(card => {
                    const utilization = card.creditLimit > 0 ? (card.currentBalance / card.creditLimit) * 100 : 0;
                    const isOverTarget = utilization > card.utilizationTarget;

                    return (
                      <tr key={card.id}>
                        <td>{card.name}</td>
                        <td className="table-currency">{formatCurrency(card.currentBalance)}</td>
                        <td className="table-currency">{formatCurrency(card.creditLimit)}</td>
                        <td>
                          <div className="flex items-center gap-sm">
                            <div className="progress" style={{ width: '60px' }}>
                              <div
                                className={`progress-bar ${isOverTarget ? 'error' : 'success'}`}
                                style={{ width: `${Math.min(100, utilization)}%` }}
                              />
                            </div>
                            <span className={isOverTarget ? 'text-error' : ''}>
                              {formatPercent(utilization)}
                            </span>
                          </div>
                        </td>
                        <td>{formatPercent(card.apr)}</td>
                        <td className="text-muted">{card.rewardsType || '-'}</td>
                        <td className="table-currency">{formatCurrency(card.annualFee)}</td>
                        <td>
                          <div className="flex gap-xs">
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => handleEditCard(card)}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-ghost btn-sm text-error"
                              onClick={() => handleRemoveCard(card.id)}
                            >
                              Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  <tr style={{ fontWeight: 600, backgroundColor: 'var(--color-gray-50)' }}>
                    <td>Total</td>
                    <td className="table-currency">{formatCurrency(totalCardBalance)}</td>
                    <td className="table-currency">{formatCurrency(totalCreditLimit)}</td>
                    <td>{formatPercent(overallUtilization)}</td>
                    <td>-</td>
                    <td>-</td>
                    <td className="table-currency">
                      {formatCurrency(scenario.creditCards.reduce((sum, c) => sum + c.annualFee, 0))}
                    </td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">💳</div>
                <h3 className="empty-state-title">No Credit Cards</h3>
                <p className="empty-state-description">Add your credit cards to track utilization.</p>
              </div>
            )}

            {/* Add Card Form */}
            <div className="p-lg border-t">
              <h4 className="mb-md">Add Credit Card</h4>
              <div className="grid grid-cols-3 gap-md">
                <div className="form-group">
                  <label className="form-label">Card Name</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., Chase Sapphire"
                    value={newCard.name || ''}
                    onChange={e => setNewCard({ ...newCard, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Credit Limit</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      value={newCard.creditLimit || ''}
                      onChange={e => setNewCard({ ...newCard, creditLimit: parseFloat(e.target.value) || 0 })}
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
                      value={newCard.currentBalance || ''}
                      onChange={e => setNewCard({ ...newCard, currentBalance: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">APR</label>
                  <div className="input-group">
                    <input
                      type="number"
                      className="form-input"
                      step="0.01"
                      value={newCard.apr || ''}
                      onChange={e => setNewCard({ ...newCard, apr: parseFloat(e.target.value) || 0 })}
                    />
                    <span className="input-group-addon">%</span>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Annual Fee</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      value={newCard.annualFee || ''}
                      onChange={e => setNewCard({ ...newCard, annualFee: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Utilization Target</label>
                  <div className="input-group">
                    <input
                      type="number"
                      className="form-input"
                      value={newCard.utilizationTarget || 30}
                      onChange={e => setNewCard({ ...newCard, utilizationTarget: parseFloat(e.target.value) || 30 })}
                    />
                    <span className="input-group-addon">%</span>
                  </div>
                </div>
              </div>
              <button
                className="btn btn-primary mt-md"
                onClick={handleAddCard}
                disabled={!newCard.name}
              >
                Add Credit Card
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Debt Modal */}
      {editingDebt && (
        <div className="modal-overlay" onClick={handleCancelDebtEdit}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Debt: {editingDebt.name}</h3>
              <button className="modal-close" onClick={handleCancelDebtEdit}>×</button>
            </div>
            <div className="modal-body">
              {validationErrors.length > 0 && (
                <div className="alert alert-error mb-md">
                  {validationErrors.map((err, i) => <div key={i}>{err}</div>)}
                </div>
              )}
              <div className="grid grid-cols-2 gap-md">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editDebtForm.name || ''}
                    onChange={e => setEditDebtForm({ ...editDebtForm, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select
                    className="form-select"
                    value={editDebtForm.type}
                    onChange={e => setEditDebtForm({ ...editDebtForm, type: e.target.value as any })}
                  >
                    {DEBT_TYPES.map(type => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Current Balance</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      value={editDebtForm.currentBalance || ''}
                      onChange={e => setEditDebtForm({ ...editDebtForm, currentBalance: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">APR</label>
                  <div className="input-group">
                    <input
                      type="number"
                      className="form-input"
                      step="0.01"
                      value={editDebtForm.apr || ''}
                      onChange={e => setEditDebtForm({ ...editDebtForm, apr: parseFloat(e.target.value) || 0 })}
                    />
                    <span className="input-group-addon">%</span>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Minimum Payment</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      value={editDebtForm.minimumPayment || ''}
                      onChange={e => setEditDebtForm({ ...editDebtForm, minimumPayment: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Monthly Payment</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      value={editDebtForm.monthlyPayment || ''}
                      onChange={e => setEditDebtForm({ ...editDebtForm, monthlyPayment: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={handleCancelDebtEdit}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveDebt}>Save Changes</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Credit Card Modal */}
      {editingCard && (
        <div className="modal-overlay" onClick={handleCancelCardEdit}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Card: {editingCard.name}</h3>
              <button className="modal-close" onClick={handleCancelCardEdit}>×</button>
            </div>
            <div className="modal-body">
              {validationErrors.length > 0 && (
                <div className="alert alert-error mb-md">
                  {validationErrors.map((err, i) => <div key={i}>{err}</div>)}
                </div>
              )}
              <div className="grid grid-cols-2 gap-md">
                <div className="form-group">
                  <label className="form-label">Card Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editCardForm.name || ''}
                    onChange={e => setEditCardForm({ ...editCardForm, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Credit Limit</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      value={editCardForm.creditLimit || ''}
                      onChange={e => setEditCardForm({ ...editCardForm, creditLimit: parseFloat(e.target.value) || 0 })}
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
                      value={editCardForm.currentBalance || ''}
                      onChange={e => setEditCardForm({ ...editCardForm, currentBalance: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">APR</label>
                  <div className="input-group">
                    <input
                      type="number"
                      className="form-input"
                      step="0.01"
                      value={editCardForm.apr || ''}
                      onChange={e => setEditCardForm({ ...editCardForm, apr: parseFloat(e.target.value) || 0 })}
                    />
                    <span className="input-group-addon">%</span>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Utilization Target</label>
                  <div className="input-group">
                    <input
                      type="number"
                      className="form-input"
                      value={editCardForm.utilizationTarget || 30}
                      onChange={e => setEditCardForm({ ...editCardForm, utilizationTarget: parseFloat(e.target.value) || 30 })}
                    />
                    <span className="input-group-addon">%</span>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Annual Fee</label>
                  <div className="input-group">
                    <span className="input-group-addon">$</span>
                    <input
                      type="number"
                      className="form-input"
                      value={editCardForm.annualFee || ''}
                      onChange={e => setEditCardForm({ ...editCardForm, annualFee: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={handleCancelCardEdit}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveCard}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
