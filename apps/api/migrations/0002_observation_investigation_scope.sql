-- Scope every observation to the investigation that retrieved it.
-- Existing observations remain readable only through their prior evidence links.
ALTER TABLE observations ADD COLUMN investigation_id TEXT REFERENCES investigations(id);
CREATE INDEX IF NOT EXISTS idx_observations_investigation_retrieved
  ON observations(investigation_id, retrieved_at);
