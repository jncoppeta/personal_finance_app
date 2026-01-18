import { Scenario, ChangelogEntry } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Check if API is available
export async function checkApiHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE.replace('/api', '')}/health`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    return response.ok;
  } catch {
    return false;
  }
}

// Scenarios API
export async function fetchScenarios(): Promise<Scenario[]> {
  const response = await fetch(`${API_BASE}/scenarios`);
  if (!response.ok) throw new Error('Failed to fetch scenarios');
  return response.json();
}

export async function fetchScenario(id: string): Promise<Scenario> {
  const response = await fetch(`${API_BASE}/scenarios/${id}`);
  if (!response.ok) throw new Error('Failed to fetch scenario');
  return response.json();
}

export async function createScenario(scenario: Scenario): Promise<Scenario> {
  const response = await fetch(`${API_BASE}/scenarios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(scenario),
  });
  if (!response.ok) throw new Error('Failed to create scenario');
  return response.json();
}

export async function updateScenario(id: string, scenario: Scenario): Promise<Scenario> {
  const response = await fetch(`${API_BASE}/scenarios/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(scenario),
  });
  if (!response.ok) throw new Error('Failed to update scenario');
  return response.json();
}

export async function deleteScenario(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/scenarios/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) throw new Error('Failed to delete scenario');
}

// App State API
export async function fetchAppState(): Promise<{ activeScenarioId: string | null }> {
  const response = await fetch(`${API_BASE}/state`);
  if (!response.ok) throw new Error('Failed to fetch app state');
  return response.json();
}

export async function updateAppState(activeScenarioId: string | null): Promise<void> {
  const response = await fetch(`${API_BASE}/state`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ activeScenarioId }),
  });
  if (!response.ok) throw new Error('Failed to update app state');
}

// Changelog API
export async function fetchChangelog(scenarioId: string): Promise<ChangelogEntry[]> {
  const response = await fetch(`${API_BASE}/scenarios/${scenarioId}/changelog`);
  if (!response.ok) throw new Error('Failed to fetch changelog');
  return response.json();
}

export async function createChangelogEntry(scenarioId: string, entry: ChangelogEntry): Promise<ChangelogEntry> {
  const response = await fetch(`${API_BASE}/scenarios/${scenarioId}/changelog`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  });
  if (!response.ok) throw new Error('Failed to create changelog entry');
  return response.json();
}

export async function updateChangelogNotes(id: string, notes: string): Promise<void> {
  const response = await fetch(`${API_BASE}/changelog/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes }),
  });
  if (!response.ok) throw new Error('Failed to update changelog notes');
}

// Bulk sync (for migration from localStorage)
export async function syncToApi(data: {
  scenarios: Scenario[];
  activeScenarioId: string | null;
  changelog: ChangelogEntry[];
}): Promise<void> {
  const response = await fetch(`${API_BASE}/sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!response.ok) throw new Error('Failed to sync data to API');
}
