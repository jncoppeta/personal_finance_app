import express, { Request, Response } from 'express';
import cors from 'cors';
import { Pool } from 'pg';

const app = express();
const PORT = process.env.PORT || 3001;

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://finance_user:finance_pass@localhost:5432/finance_db',
});

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/health', async (req: Request, res: Response) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'healthy', database: 'connected' });
  } catch (error) {
    res.status(500).json({ status: 'unhealthy', database: 'disconnected' });
  }
});

// ==========================================
// SCENARIOS ENDPOINTS
// ==========================================

// Get all scenarios
app.get('/api/scenarios', async (req: Request, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT id, name, data, is_archived, created_at, updated_at FROM scenarios ORDER BY updated_at DESC'
    );

    const scenarios = result.rows.map(row => ({
      ...row.data,
      id: row.id,
      name: row.name,
      isArchived: row.is_archived,
    }));

    res.json(scenarios);
  } catch (error) {
    console.error('Error fetching scenarios:', error);
    res.status(500).json({ error: 'Failed to fetch scenarios' });
  }
});

// Get single scenario
app.get('/api/scenarios/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT id, name, data, is_archived FROM scenarios WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Scenario not found' });
    }

    const row = result.rows[0];
    res.json({
      ...row.data,
      id: row.id,
      name: row.name,
      isArchived: row.is_archived,
    });
  } catch (error) {
    console.error('Error fetching scenario:', error);
    res.status(500).json({ error: 'Failed to fetch scenario' });
  }
});

// Create scenario
app.post('/api/scenarios', async (req: Request, res: Response) => {
  try {
    const scenario = req.body;
    const { id, name, isArchived, ...data } = scenario;

    await pool.query(
      'INSERT INTO scenarios (id, name, data, is_archived) VALUES ($1, $2, $3, $4)',
      [id, name, JSON.stringify(data), isArchived || false]
    );

    res.status(201).json(scenario);
  } catch (error) {
    console.error('Error creating scenario:', error);
    res.status(500).json({ error: 'Failed to create scenario' });
  }
});

// Update scenario
app.put('/api/scenarios/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const scenario = req.body;
    const { name, isArchived, ...data } = scenario;

    const result = await pool.query(
      'UPDATE scenarios SET name = $1, data = $2, is_archived = $3 WHERE id = $4 RETURNING *',
      [name, JSON.stringify(data), isArchived || false, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Scenario not found' });
    }

    res.json(scenario);
  } catch (error) {
    console.error('Error updating scenario:', error);
    res.status(500).json({ error: 'Failed to update scenario' });
  }
});

// Delete scenario
app.delete('/api/scenarios/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    await pool.query('DELETE FROM scenarios WHERE id = $1', [id]);

    res.status(204).send();
  } catch (error) {
    console.error('Error deleting scenario:', error);
    res.status(500).json({ error: 'Failed to delete scenario' });
  }
});

// ==========================================
// APP STATE ENDPOINTS
// ==========================================

// Get active scenario ID
app.get('/api/state', async (req: Request, res: Response) => {
  try {
    const result = await pool.query('SELECT active_scenario_id FROM app_state WHERE id = 1');

    res.json({
      activeScenarioId: result.rows[0]?.active_scenario_id || null,
    });
  } catch (error) {
    console.error('Error fetching app state:', error);
    res.status(500).json({ error: 'Failed to fetch app state' });
  }
});

// Set active scenario ID
app.put('/api/state', async (req: Request, res: Response) => {
  try {
    const { activeScenarioId } = req.body;

    await pool.query(
      'UPDATE app_state SET active_scenario_id = $1 WHERE id = 1',
      [activeScenarioId]
    );

    res.json({ activeScenarioId });
  } catch (error) {
    console.error('Error updating app state:', error);
    res.status(500).json({ error: 'Failed to update app state' });
  }
});

// ==========================================
// CHANGELOG ENDPOINTS
// ==========================================

// Get changelog for a scenario
app.get('/api/scenarios/:scenarioId/changelog', async (req: Request, res: Response) => {
  try {
    const { scenarioId } = req.params;

    const result = await pool.query(
      'SELECT id, timestamp, summary, changes, notes, snapshot FROM changelog WHERE scenario_id = $1 ORDER BY timestamp DESC',
      [scenarioId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching changelog:', error);
    res.status(500).json({ error: 'Failed to fetch changelog' });
  }
});

// Add changelog entry
app.post('/api/scenarios/:scenarioId/changelog', async (req: Request, res: Response) => {
  try {
    const { scenarioId } = req.params;
    const entry = req.body;

    await pool.query(
      'INSERT INTO changelog (id, scenario_id, timestamp, summary, changes, notes, snapshot) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [entry.id, scenarioId, entry.timestamp, entry.summary, JSON.stringify(entry.changes), entry.notes, entry.snapshot ? JSON.stringify(entry.snapshot) : null]
    );

    res.status(201).json(entry);
  } catch (error) {
    console.error('Error creating changelog entry:', error);
    res.status(500).json({ error: 'Failed to create changelog entry' });
  }
});

// Update changelog entry notes
app.patch('/api/changelog/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    await pool.query('UPDATE changelog SET notes = $1 WHERE id = $2', [notes, id]);

    res.json({ id, notes });
  } catch (error) {
    console.error('Error updating changelog entry:', error);
    res.status(500).json({ error: 'Failed to update changelog entry' });
  }
});

// ==========================================
// BULK SYNC ENDPOINT (for initial migration)
// ==========================================

app.post('/api/sync', async (req: Request, res: Response) => {
  const client = await pool.connect();

  try {
    const { scenarios, activeScenarioId, changelog } = req.body;

    await client.query('BEGIN');

    // Clear existing data
    await client.query('DELETE FROM changelog');
    await client.query('DELETE FROM scenarios');

    // Insert scenarios
    for (const scenario of scenarios) {
      const { id, name, isArchived, ...data } = scenario;
      await client.query(
        'INSERT INTO scenarios (id, name, data, is_archived) VALUES ($1, $2, $3, $4)',
        [id, name, JSON.stringify(data), isArchived || false]
      );

      // Insert changelog entries for this scenario
      const scenarioChangelog = changelog?.filter((c: any) => c.scenarioId === id) || [];
      for (const entry of scenarioChangelog) {
        await client.query(
          'INSERT INTO changelog (id, scenario_id, timestamp, summary, changes, notes, snapshot) VALUES ($1, $2, $3, $4, $5, $6, $7)',
          [entry.id, id, entry.timestamp, entry.summary, JSON.stringify(entry.changes), entry.notes, entry.snapshot ? JSON.stringify(entry.snapshot) : null]
        );
      }
    }

    // Set active scenario
    await client.query(
      'UPDATE app_state SET active_scenario_id = $1 WHERE id = 1',
      [activeScenarioId]
    );

    await client.query('COMMIT');

    res.json({ success: true, message: 'Data synced successfully' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error syncing data:', error);
    res.status(500).json({ error: 'Failed to sync data' });
  } finally {
    client.release();
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`API server running on port ${PORT}`);
});
