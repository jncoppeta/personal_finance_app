import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { useAppStore } from '../store';
import { calculateMonthlyBreakdown } from '../utils/calculations';

export default function ScenarioSelector() {
  const navigate = useNavigate();
  const {
    scenarios,
    activeScenarioId,
    setActiveScenario,
    createScenario,
    duplicateScenario,
    archiveScenario,
    deleteScenario,
  } = useAppStore();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDuplicateModal, setShowDuplicateModal] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const activeScenarios = scenarios.filter(s => !s.isArchived);
  const archivedScenarios = scenarios.filter(s => s.isArchived);

  const handleCreate = () => {
    if (!newName.trim()) return;
    const scenario = createScenario(newName.trim(), newDescription.trim());
    setActiveScenario(scenario.id);
    setShowCreateModal(false);
    setNewName('');
    setNewDescription('');
    navigate('/edit');
  };

  const handleDuplicate = () => {
    if (!showDuplicateModal || !newName.trim()) return;
    const scenario = duplicateScenario(showDuplicateModal, newName.trim());
    if (scenario) {
      setActiveScenario(scenario.id);
    }
    setShowDuplicateModal(null);
    setNewName('');
    navigate('/');
  };

  const handleSelect = (scenarioId: string) => {
    setActiveScenario(scenarioId);
    navigate('/');
  };

  const handleArchive = (scenarioId: string) => {
    if (confirm('Archive this scenario? You can restore it later.')) {
      archiveScenario(scenarioId);
    }
  };

  const handleDelete = (scenarioId: string) => {
    if (confirm('Permanently delete this scenario? This cannot be undone.')) {
      deleteScenario(scenarioId);
    }
  };

  const handleRestore = (scenarioId: string) => {
    // Unarchive by updating the scenario
    useAppStore.getState().updateScenario(scenarioId, { isArchived: false });
  };

  return (
    <div className="container" style={{ maxWidth: '900px', paddingTop: 'var(--spacing-2xl)' }}>
      <header className="flex justify-between items-center mb-xl">
        <div>
          <h1>Scenarios</h1>
          <p className="text-muted">Create and compare different financial plans</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Scenario
        </button>
      </header>

      {/* Active Scenarios */}
      <div className="mb-xl">
        <h2 className="mb-md">Active Scenarios ({activeScenarios.length})</h2>
        {activeScenarios.length > 0 ? (
          <div className="grid gap-md">
            {activeScenarios.map(scenario => {
              const breakdown = calculateMonthlyBreakdown(scenario);
              const isActive = scenario.id === activeScenarioId;

              return (
                <div
                  key={scenario.id}
                  className={`card ${isActive ? 'border' : ''}`}
                  style={{
                    borderColor: isActive ? 'var(--color-primary)' : undefined,
                    borderWidth: isActive ? '2px' : undefined,
                  }}
                >
                  <div className="card-body flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-sm mb-sm">
                        <h3 className="font-semibold">{scenario.name}</h3>
                        {isActive && (
                          <span className="badge badge-primary">Active</span>
                        )}
                      </div>
                      {scenario.description && (
                        <p className="text-sm text-muted mb-sm">{scenario.description}</p>
                      )}
                      <div className="flex gap-lg text-sm">
                        <div>
                          <span className="text-muted">Take-Home: </span>
                          <span className="font-mono font-medium">
                            ${breakdown.takeHomePay.toFixed(2)}/mo
                          </span>
                        </div>
                        <div>
                          <span className="text-muted">Last Updated: </span>
                          <span>{format(new Date(scenario.updatedAt), 'MMM d, yyyy')}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-sm">
                      {!isActive && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleSelect(scenario.id)}
                        >
                          Select
                        </button>
                      )}
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setShowDuplicateModal(scenario.id);
                          setNewName(`${scenario.name} (Copy)`);
                        }}
                      >
                        Duplicate
                      </button>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleArchive(scenario.id)}
                      >
                        Archive
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card">
            <div className="empty-state">
              <div className="empty-state-icon">📊</div>
              <h3 className="empty-state-title">No Scenarios Yet</h3>
              <p className="empty-state-description">
                Create your first scenario to start planning your income distribution.
              </p>
              <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                Create Scenario
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Archived Scenarios */}
      {archivedScenarios.length > 0 && (
        <div>
          <button
            className="flex items-center gap-sm text-muted mb-md"
            style={{ background: 'none', border: 'none' }}
            onClick={() => setShowArchived(!showArchived)}
          >
            <span>{showArchived ? '▼' : '▶'}</span>
            <span>Archived Scenarios ({archivedScenarios.length})</span>
          </button>

          {showArchived && (
            <div className="grid gap-md">
              {archivedScenarios.map(scenario => (
                <div key={scenario.id} className="card" style={{ opacity: 0.7 }}>
                  <div className="card-body flex justify-between items-center">
                    <div>
                      <h3 className="font-semibold">{scenario.name}</h3>
                      <p className="text-sm text-muted">
                        Archived • Last updated {format(new Date(scenario.updatedAt), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <div className="flex gap-sm">
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleRestore(scenario.id)}
                      >
                        Restore
                      </button>
                      <button
                        className="btn btn-ghost btn-sm text-error"
                        onClick={() => handleDelete(scenario.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Scenario</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Scenario Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g., 2024 Baseline, Higher Salary"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description (optional)</label>
                <textarea
                  className="form-input"
                  rows={3}
                  placeholder="Notes about this scenario..."
                  value={newDescription}
                  onChange={e => setNewDescription(e.target.value)}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleCreate}
                disabled={!newName.trim()}
              >
                Create Scenario
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Duplicate Modal */}
      {showDuplicateModal && (
        <div className="modal-overlay" onClick={() => setShowDuplicateModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Duplicate Scenario</h3>
              <button className="modal-close" onClick={() => setShowDuplicateModal(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">New Scenario Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g., Higher Rent Scenario"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  autoFocus
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDuplicateModal(null)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleDuplicate}
                disabled={!newName.trim()}
              >
                Duplicate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tips */}
      <div className="card mt-xl">
        <div className="card-header">
          <h3>Scenario Planning Tips</h3>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-3 gap-lg">
            <div>
              <h4 className="font-medium mb-sm">Baseline First</h4>
              <p className="text-sm text-muted">
                Start with a "Baseline" scenario that reflects your current situation accurately.
              </p>
            </div>
            <div>
              <h4 className="font-medium mb-sm">What-If Scenarios</h4>
              <p className="text-sm text-muted">
                Duplicate your baseline to explore changes like a raise, new rent, or different savings rate.
              </p>
            </div>
            <div>
              <h4 className="font-medium mb-sm">Compare & Decide</h4>
              <p className="text-sm text-muted">
                Switch between scenarios to compare monthly breakdowns and make informed decisions.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
