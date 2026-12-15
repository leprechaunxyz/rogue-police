-- Atomic v2 request quota reservations.
-- Subject hashes avoid storing raw client IP addresses.

CREATE TABLE IF NOT EXISTS api_rate_limits (
  subject_hash TEXT NOT NULL,
  window_start TEXT NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (subject_hash, window_start)
);

CREATE INDEX IF NOT EXISTS idx_api_rate_limits_window
  ON api_rate_limits(window_start);
