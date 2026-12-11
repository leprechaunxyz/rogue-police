-- Read-only baseline captured from production D1 on 2026-12-11.
-- This file documents existing schema only. Do not replay against production.

CREATE TABLE scan_usage (
  ip TEXT NOT NULL,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(ip, day)
);

CREATE TABLE scans (
  id TEXT PRIMARY KEY,
  token_address TEXT NOT NULL,
  token_name TEXT,
  token_symbol TEXT,
  verdict TEXT NOT NULL,
  risk_score INTEGER,
  confidence TEXT,
  result_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  client_id TEXT
);

CREATE TABLE wallet_findings (
  id TEXT PRIMARY KEY,
  scan_id TEXT NOT NULL,
  wallet_address TEXT NOT NULL,
  pattern TEXT NOT NULL,
  risk_score INTEGER,
  evidence_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY(scan_id) REFERENCES scans(id)
);
