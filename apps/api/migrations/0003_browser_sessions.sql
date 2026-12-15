-- Server-issued anonymous browser sessions.
-- Raw session tokens are never stored; only SHA-256 digests are persisted.
CREATE TABLE IF NOT EXISTS browser_sessions (
  token_hash TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_browser_sessions_expiry
  ON browser_sessions(expires_at);
