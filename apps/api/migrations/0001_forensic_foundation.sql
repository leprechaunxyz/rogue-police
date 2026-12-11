-- Additive-only forensic foundation.
-- This migration has NOT been applied to production.
-- Existing scans, scan_usage and wallet_findings tables remain untouched.

CREATE TABLE IF NOT EXISTS entities (
  id TEXT PRIMARY KEY,
  chain TEXT NOT NULL CHECK (chain = 'solana'),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('token', 'wallet', 'pool')),
  address TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  first_seen_at TEXT,
  last_seen_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (chain, entity_type, address)
);

CREATE TABLE IF NOT EXISTS investigations (
  id TEXT PRIMARY KEY,
  subject_entity_id TEXT NOT NULL REFERENCES entities(id),
  status TEXT NOT NULL CHECK (status IN ('queued', 'running', 'complete', 'partial', 'failed')),
  verdict TEXT CHECK (verdict IN ('HEALTHY', 'CAUTION', 'HIGH RISK', 'INSUFFICIENT DATA')),
  risk_score INTEGER CHECK (risk_score BETWEEN 0 AND 100),
  confidence TEXT CHECK (confidence IN ('high', 'medium', 'low', 'insufficient')),
  coverage REAL CHECK (coverage BETWEEN 0 AND 1),
  methodology_version TEXT NOT NULL,
  started_at TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS observations (
  id TEXT PRIMARY KEY,
  entity_id TEXT NOT NULL REFERENCES entities(id),
  provider TEXT NOT NULL CHECK (provider = 'coingecko'),
  endpoint TEXT NOT NULL,
  event_at TEXT,
  retrieved_at TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  pagination_json TEXT NOT NULL DEFAULT '{}',
  completeness TEXT NOT NULL DEFAULT 'unknown'
    CHECK (completeness IN ('complete', 'partial', 'unknown', 'unavailable')),
  request_fingerprint TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS evidence (
  id TEXT PRIMARY KEY,
  investigation_id TEXT NOT NULL REFERENCES investigations(id),
  entity_id TEXT REFERENCES entities(id),
  observation_id TEXT REFERENCES observations(id),
  evidence_class TEXT NOT NULL
    CHECK (evidence_class IN ('observed', 'derived', 'hypothesis', 'annotation')),
  polarity TEXT NOT NULL CHECK (polarity IN ('risk', 'reassuring', 'neutral')),
  status TEXT NOT NULL CHECK (status IN ('supported', 'contradicted', 'unresolved')),
  dependency_key TEXT NOT NULL,
  domain TEXT NOT NULL,
  severity REAL NOT NULL CHECK (severity BETWEEN 0 AND 100),
  confidence REAL NOT NULL CHECK (confidence BETWEEN 0 AND 1),
  coverage REAL NOT NULL CHECK (coverage BETWEEN 0 AND 1),
  recency REAL NOT NULL CHECK (recency BETWEEN 0 AND 1),
  critical INTEGER NOT NULL DEFAULT 0 CHECK (critical IN (0, 1)),
  title TEXT NOT NULL,
  detail TEXT NOT NULL,
  methodology_version TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS evidence_links (
  id TEXT PRIMARY KEY,
  evidence_id TEXT NOT NULL REFERENCES evidence(id),
  related_entity_id TEXT NOT NULL REFERENCES entities(id),
  relationship_type TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('outbound', 'inbound', 'bidirectional')),
  confidence REAL NOT NULL CHECK (confidence BETWEEN 0 AND 1),
  provenance_json TEXT NOT NULL,
  observed_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS findings (
  id TEXT PRIMARY KEY,
  investigation_id TEXT NOT NULL REFERENCES investigations(id),
  domain TEXT NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('supported', 'contradicted', 'unresolved')),
  summary TEXT NOT NULL,
  evidence_ids_json TEXT NOT NULL DEFAULT '[]',
  counter_evidence_ids_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS investigation_snapshots (
  id TEXT PRIMARY KEY,
  investigation_id TEXT NOT NULL REFERENCES investigations(id),
  snapshot_number INTEGER NOT NULL,
  verdict TEXT NOT NULL CHECK (verdict IN ('HEALTHY', 'CAUTION', 'HIGH RISK', 'INSUFFICIENT DATA')),
  risk_score INTEGER CHECK (risk_score BETWEEN 0 AND 100),
  confidence TEXT NOT NULL,
  coverage REAL NOT NULL CHECK (coverage BETWEEN 0 AND 1),
  payload_json TEXT NOT NULL,
  methodology_version TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (investigation_id, snapshot_number)
);

CREATE TABLE IF NOT EXISTS methodology_versions (
  version TEXT PRIMARY KEY,
  description TEXT NOT NULL,
  configuration_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  investigation_id TEXT REFERENCES investigations(id),
  action TEXT NOT NULL,
  actor_id TEXT,
  payload_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_entities_address ON entities(chain, address);
CREATE INDEX IF NOT EXISTS idx_observations_entity_event ON observations(entity_id, event_at);
CREATE INDEX IF NOT EXISTS idx_observations_endpoint_retrieved ON observations(endpoint, retrieved_at);
CREATE INDEX IF NOT EXISTS idx_evidence_investigation_domain ON evidence(investigation_id, domain);
CREATE INDEX IF NOT EXISTS idx_evidence_dependency ON evidence(investigation_id, dependency_key);
CREATE INDEX IF NOT EXISTS idx_evidence_links_related ON evidence_links(related_entity_id);
CREATE INDEX IF NOT EXISTS idx_findings_investigation_domain ON findings(investigation_id, domain);
CREATE INDEX IF NOT EXISTS idx_snapshots_investigation_created ON investigation_snapshots(investigation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_investigation_created ON audit_events(investigation_id, created_at);
