import { StateStorage } from 'zustand/middleware';
import * as api from '../api/client';

// API connection status
let apiConnected = false;
let apiChecked = false;

export async function initializeStorage(): Promise<boolean> {
  if (apiChecked) return apiConnected;

  try {
    apiConnected = await api.checkApiHealth();
    apiChecked = true;

    if (!apiConnected) {
      console.error('API is not available. Please ensure the backend server is running.');
    } else {
      console.log('Storage mode: API (Postgres)');
    }

    return apiConnected;
  } catch (error) {
    apiConnected = false;
    apiChecked = true;
    console.error('Failed to connect to API:', error);
    return false;
  }
}

export function isUsingApi(): boolean {
  return apiConnected;
}

export function isApiAvailable(): boolean {
  return apiConnected;
}

// API-only storage (no localStorage fallback)
export const hybridStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    if (!apiChecked) {
      await initializeStorage();
    }

    if (!apiConnected) {
      console.error('Cannot load data: API is not available');
      return null;
    }

    try {
      const [scenarios, state] = await Promise.all([
        api.fetchScenarios(),
        api.fetchAppState(),
      ]);

      // Build the state object matching expected format
      const apiData = {
        state: {
          scenarios,
          activeScenarioId: state.activeScenarioId,
          changelog: [],
          snapshots: [],
        },
        version: 0,
      };

      if (scenarios.length > 0) {
        return JSON.stringify(apiData);
      }

      return null;
    } catch (error) {
      console.error('Failed to fetch from API:', error);
      return null;
    }
  },

  setItem: async (name: string, value: string): Promise<void> => {
    if (!apiConnected) {
      console.error('Cannot save data: API is not available');
      return;
    }

    try {
      const parsed = JSON.parse(value);
      const { scenarios, activeScenarioId, changelog } = parsed.state;

      // Sync scenarios to API
      await api.syncToApi({
        scenarios,
        activeScenarioId,
        changelog: changelog || [],
      });
    } catch (error) {
      console.error('Failed to sync to API:', error);
    }
  },

  removeItem: (name: string): void => {
    // No-op: We don't remove data from the API
    console.log('removeItem called - no action taken for API storage');
  },
};
