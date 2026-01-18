import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store';

export default function Welcome() {
  const navigate = useNavigate();
  const { createScenario, setActiveScenario } = useAppStore();
  const [scenarioName, setScenarioName] = useState('');
  const [description, setDescription] = useState('');

  const handleCreate = () => {
    if (!scenarioName.trim()) return;

    const scenario = createScenario(scenarioName.trim(), description.trim());
    setActiveScenario(scenario.id);
    navigate('/edit');
  };

  return (
    <div className="flex items-center justify-center" style={{ minHeight: '100vh', padding: 'var(--spacing-xl)' }}>
      <div className="card" style={{ maxWidth: '32rem', width: '100%' }}>
        <div className="card-header text-center">
          <h1 style={{ fontSize: '1.5rem', marginBottom: 'var(--spacing-sm)' }}>
            Welcome to Income Distribution Planner
          </h1>
          <p className="text-muted text-sm" style={{ marginBottom: 0 }}>
            A tool to help you visualize and manage how your income is distributed across spending categories.
          </p>
        </div>

        <div className="card-body">
          <div className="form-group">
            <label className="form-label">Scenario Name</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g., 2024 Baseline, Current Plan"
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
              autoFocus
            />
            <p className="form-hint">
              You can create multiple scenarios to compare different financial situations.
            </p>
          </div>

          <div className="form-group">
            <label className="form-label">Description (Optional)</label>
            <textarea
              className="form-input"
              rows={3}
              placeholder="Add any notes about this scenario..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <button
            className="btn btn-primary w-full btn-lg"
            onClick={handleCreate}
            disabled={!scenarioName.trim()}
          >
            Create Plan
          </button>
        </div>

        <div className="card-footer">
          <div className="text-sm text-muted text-center">
            <p style={{ marginBottom: 'var(--spacing-sm)' }}>
              <strong>What you'll set up:</strong>
            </p>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              <li>💰 Income sources and pay frequency</li>
              <li>📋 Pre-tax deductions (401k, health insurance, etc.)</li>
              <li>🏛️ Tax withholdings</li>
              <li>🏠 Fixed monthly costs (rent, utilities, etc.)</li>
              <li>📈 Investment contributions</li>
              <li>💵 Savings goals</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
