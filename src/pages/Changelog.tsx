import { useState } from 'react';
import { format } from 'date-fns';
import { useAppStore } from '../store';
import { ChangelogEntry } from '../types';

export default function Changelog() {
  const { getActiveScenario, getChangelogForScenario, addChangelogNote, getSnapshotsForScenario, restoreSnapshot } = useAppStore();
  const scenario = getActiveScenario();
  const [expandedEntry, setExpandedEntry] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState<Record<string, string>>({});

  if (!scenario) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📝</div>
        <h2 className="empty-state-title">No Scenario Selected</h2>
        <p className="empty-state-description">Please select or create a scenario to view changelog.</p>
      </div>
    );
  }

  const changelog = getChangelogForScenario(scenario.id);
  const snapshots = getSnapshotsForScenario(scenario.id);

  const handleAddNote = (entryId: string) => {
    if (noteInput[entryId]?.trim()) {
      addChangelogNote(entryId, noteInput[entryId].trim());
      setNoteInput(prev => ({ ...prev, [entryId]: '' }));
    }
  };

  const handleRestore = (snapshotId: string) => {
    if (confirm('Are you sure you want to restore this version? Current changes will be replaced.')) {
      restoreSnapshot(snapshotId);
    }
  };

  // Sort changelog by timestamp, newest first
  const sortedChangelog = [...changelog].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return (
    <div>
      <header className="mb-xl">
        <h1>Changelog & Versions</h1>
        <p className="text-muted">{scenario.name}</p>
      </header>

      {sortedChangelog.length > 0 ? (
        <div className="card">
          <div className="card-header">
            <h2>Change History</h2>
            <p className="text-sm text-muted mt-sm">
              {sortedChangelog.length} change{sortedChangelog.length !== 1 ? 's' : ''} recorded
            </p>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {sortedChangelog.map((entry, index) => (
              <div
                key={entry.id}
                className={`border-b ${expandedEntry === entry.id ? 'bg-gray-50' : ''}`}
                style={{ borderBottom: index === sortedChangelog.length - 1 ? 'none' : undefined }}
              >
                <button
                  className="w-full p-lg text-left flex items-center justify-between"
                  onClick={() => setExpandedEntry(expandedEntry === entry.id ? null : entry.id)}
                  style={{ background: 'none', border: 'none' }}
                >
                  <div className="flex items-center gap-md">
                    <div
                      style={{
                        width: '12px',
                        height: '12px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--color-primary)',
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <div className="font-medium">
                        {format(new Date(entry.timestamp), 'MMM d, yyyy h:mm a')}
                      </div>
                      <div className="text-sm text-muted">
                        {entry.changes.length} change{entry.changes.length !== 1 ? 's' : ''}
                        {entry.userNote && ` • "${entry.userNote}"`}
                      </div>
                    </div>
                  </div>
                  <span className="text-muted">{expandedEntry === entry.id ? '▼' : '▶'}</span>
                </button>

                {expandedEntry === entry.id && (
                  <div className="p-lg pt-0">
                    {/* Changes List */}
                    <div className="mb-lg">
                      <h4 className="text-sm font-semibold text-muted mb-md">Changes</h4>
                      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                        {entry.changes.map((change, i) => (
                          <li key={i} className="flex items-start gap-sm mb-sm">
                            <span className="text-muted">•</span>
                            <span>{change.description}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* User Note */}
                    <div className="mb-lg">
                      <h4 className="text-sm font-semibold text-muted mb-md">Note</h4>
                      {entry.userNote ? (
                        <p className="text-sm" style={{ fontStyle: 'italic' }}>"{entry.userNote}"</p>
                      ) : (
                        <div className="flex gap-sm">
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Add a note about this change..."
                            value={noteInput[entry.id] || ''}
                            onChange={e => setNoteInput(prev => ({ ...prev, [entry.id]: e.target.value }))}
                          />
                          <button
                            className="btn btn-secondary"
                            onClick={() => handleAddNote(entry.id)}
                            disabled={!noteInput[entry.id]?.trim()}
                          >
                            Add Note
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Restore Button */}
                    {entry.snapshotId && (
                      <div>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleRestore(entry.snapshotId!)}
                        >
                          Restore This Version
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📝</div>
            <h3 className="empty-state-title">No Changes Yet</h3>
            <p className="empty-state-description">
              Changes to your plan will be automatically tracked here.
              Edit your plan to see the changelog in action.
            </p>
          </div>
        </div>
      )}

      {/* How it works */}
      <div className="card mt-xl">
        <div className="card-header">
          <h3>How Changelog Works</h3>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-3 gap-lg">
            <div>
              <h4 className="font-medium mb-sm">Automatic Tracking</h4>
              <p className="text-sm text-muted">
                Every time you save changes to your plan, we automatically record what changed
                with a detailed diff summary.
              </p>
            </div>
            <div>
              <h4 className="font-medium mb-sm">Version Snapshots</h4>
              <p className="text-sm text-muted">
                Each change creates a full snapshot of your plan, allowing you to restore
                to any previous version if needed.
              </p>
            </div>
            <div>
              <h4 className="font-medium mb-sm">Personal Notes</h4>
              <p className="text-sm text-muted">
                Add optional notes to any change to remember why you made the adjustment
                (e.g., "Raise effective March", "New rent amount").
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Summary */}
      <div className="card mt-lg">
        <div className="card-header">
          <h3>Change Summary</h3>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-3 gap-md">
            <div className="stat-card border rounded-md">
              <div className="stat-label">Total Changes</div>
              <div className="stat-value">{sortedChangelog.length}</div>
            </div>
            <div className="stat-card border rounded-md">
              <div className="stat-label">Last Updated</div>
              <div className="stat-value text-lg">
                {sortedChangelog.length > 0
                  ? format(new Date(sortedChangelog[0].timestamp), 'MMM d, yyyy')
                  : 'Never'}
              </div>
            </div>
            <div className="stat-card border rounded-md">
              <div className="stat-label">Snapshots Available</div>
              <div className="stat-value">{snapshots.length}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
