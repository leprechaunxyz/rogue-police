-- Scope every observation to the investigation that retrieved it.
-- The investigation_id column is created in 0001_forensic_foundation.sql.
-- This migration adds the supporting lookup index only.
CREATE INDEX IF NOT EXISTS idx_observations_investigation_retrieved
  ON observations(investigation_id, retrieved_at);
