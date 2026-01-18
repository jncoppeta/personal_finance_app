-- Initialize database schema for Income Distribution Planner

-- Scenarios table - stores the main scenario data as JSONB
CREATE TABLE IF NOT EXISTS scenarios (
    id UUID PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    data JSONB NOT NULL,
    is_archived BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- App state table - stores global app state
CREATE TABLE IF NOT EXISTS app_state (
    id INTEGER PRIMARY KEY DEFAULT 1,
    active_scenario_id UUID REFERENCES scenarios(id) ON DELETE SET NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT single_row CHECK (id = 1)
);

-- Changelog table - stores change history
CREATE TABLE IF NOT EXISTS changelog (
    id UUID PRIMARY KEY,
    scenario_id UUID REFERENCES scenarios(id) ON DELETE CASCADE,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    summary TEXT NOT NULL,
    changes JSONB NOT NULL,
    notes TEXT,
    snapshot JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_scenarios_archived ON scenarios(is_archived);
CREATE INDEX IF NOT EXISTS idx_changelog_scenario ON changelog(scenario_id);
CREATE INDEX IF NOT EXISTS idx_changelog_timestamp ON changelog(timestamp DESC);

-- Initialize app state with a single row
INSERT INTO app_state (id, active_scenario_id)
VALUES (1, NULL)
ON CONFLICT (id) DO NOTHING;

-- Function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers to auto-update updated_at
DROP TRIGGER IF EXISTS update_scenarios_updated_at ON scenarios;
CREATE TRIGGER update_scenarios_updated_at
    BEFORE UPDATE ON scenarios
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_app_state_updated_at ON app_state;
CREATE TRIGGER update_app_state_updated_at
    BEFORE UPDATE ON app_state
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
