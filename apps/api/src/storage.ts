import type { Assessment, EvidenceClass, EvidencePolarity, Finding } from "@rogue-police/forensics";

export interface D1Result<T = unknown> {
  success: boolean;
  results?: T[];
  meta?: { changes?: number; duration?: number };
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(columnName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}

export interface D1Database {
  prepare(sql: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
}

export interface EntityInput {
  type: "token" | "wallet" | "pool";
  address: string;
  metadata?: Record<string, unknown>;
}

export interface ObservationInput {
  entity: EntityInput;
  endpoint: string;
  eventAt?: string | null;
  retrievedAt?: string;
  payload: unknown;
  pagination?: Record<string, unknown>;
  completeness: "complete" | "partial" | "unknown" | "unavailable";
  requestFingerprint?: string | null;
}

export interface EvidenceInput {
  entity?: EntityInput;
  observationIndex?: number;
  observationId?: string;
  relationshipType?: string;
  direction?: "outbound" | "inbound" | "bidirectional";
  finding: Finding;
  title: string;
  detail: string;
}

export interface FindingInput {
  domain: string;
  title: string;
  status: "supported" | "contradicted" | "unresolved";
  summary: string;
  evidenceIndexes: number[];
  counterEvidenceIndexes: number[];
}

export interface InvestigationCaseInput {
  subject: EntityInput;
  status: "queued" | "running" | "complete" | "partial" | "failed";
  assessment: Assessment;
  methodologyVersion: string;
  methodologyDescription?: string;
  methodologyConfiguration?: Record<string, unknown>;
  report?: Record<string, unknown>;
  observations: ObservationInput[];
  evidence: EvidenceInput[];
  findings: FindingInput[];
  actorId?: string | null;
}

export interface PersistedCase {
  investigationId: string;
  subjectEntityId: string;
  snapshotId: string;
  observationIds: string[];
  evidenceIds: string[];
}

const now = () => new Date().toISOString();
const id = () => crypto.randomUUID();
const json = (value: unknown): string => JSON.stringify(value ?? null);

function assertText(value: string, field: string, max = 512): void {
  if (!value.trim() || value.length > max) throw new Error(`Invalid ${field}.`);
}

function assertJsonSize(value: unknown, field: string, maxBytes = 262_144): void {
  if (new TextEncoder().encode(json(value)).byteLength > maxBytes) {
    throw new Error(`${field} exceeds the ${maxBytes}-byte storage limit.`);
  }
}

function entityKey(entity: EntityInput): string {
  return entity.type + "::" + entity.address;
}


/**
 * Persists a complete, provenance-linked investigation case.
 * Entity identities are resolved before the case batch. The investigation,
 * observations, evidence, findings, snapshot and audit event are then written
 * together so a partial case is not silently published.
 */
export async function persistInvestigationCase(
  db: D1Database,
  input: InvestigationCaseInput,
): Promise<PersistedCase> {
  assertText(input.methodologyVersion, "methodology version", 128);
  assertJsonSize(input.assessment, "Assessment", 65_536);
  assertJsonSize(input.report, "Investigation report", 262_144);

  for (const observation of input.observations) {
    assertText(observation.endpoint, "CoinGecko endpoint", 512);
    assertJsonSize(observation.payload, "Observation payload", 1_048_576);
  }
  for (const evidence of input.evidence) {
    assertText(evidence.title, "evidence title");
    assertText(evidence.detail, "evidence detail", 8_192);
    if (evidence.relationshipType) assertText(evidence.relationshipType, "relationship type", 128);
    if (!Number.isFinite(evidence.finding.severity) || evidence.finding.severity < 0 || evidence.finding.severity > 100 ||
        !Number.isFinite(evidence.finding.confidence) || evidence.finding.confidence < 0 || evidence.finding.confidence > 1 ||
        !Number.isFinite(evidence.finding.coverage) || evidence.finding.coverage < 0 || evidence.finding.coverage > 1 ||
        !Number.isFinite(evidence.finding.recency) || evidence.finding.recency < 0 || evidence.finding.recency > 1) {
      throw new Error("Evidence metrics are outside their allowed ranges.");
    }
    if (evidence.observationIndex !== undefined &&
        (!Number.isInteger(evidence.observationIndex) ||
         evidence.observationIndex < 0 ||
         evidence.observationIndex >= input.observations.length)) {
      throw new Error("Evidence references an invalid observation index.");
    }
    if (evidence.observationId !== undefined && evidence.observationIndex === undefined) {
      throw new Error("Evidence must reference an observation from the current investigation.");
    }
  }
  for (const finding of input.findings) {
    for (const index of [...finding.evidenceIndexes, ...finding.counterEvidenceIndexes]) {
      if (!Number.isInteger(index) || index < 0 || index >= input.evidence.length) {
        throw new Error("Finding references an invalid evidence index.");
      }
    }
  }

  const timestamp = now();
  const entities = new Map<string, EntityInput>();
  const registerEntity = (entity: EntityInput) => {
    assertText(entity.address, "entity address", 128);
    assertJsonSize(entity.metadata, "Entity metadata", 65_536);
    entities.set(entityKey(entity), entity);
  };
  registerEntity(input.subject);
  for (const observation of input.observations) registerEntity(observation.entity);
  for (const evidence of input.evidence) if (evidence.entity) registerEntity(evidence.entity);

  // D1 batch is transactional: entity upserts and all case records commit or roll back together.
  const entityBindings = (entity: EntityInput) => [entity.type, entity.address];
  const investigationId = id();
  const snapshotId = id();
  const observationIds = input.observations.map(() => id());
  const evidenceIds = input.evidence.map(() => id());
  const statements: D1PreparedStatement[] = [];

  for (const entity of entities.values()) {
    statements.push(db.prepare(
      `INSERT INTO entities
        (id, chain, entity_type, address, metadata_json, first_seen_at, last_seen_at, created_at, updated_at)
       VALUES (?, 'solana', ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(chain, entity_type, address) DO UPDATE SET
         metadata_json = CASE
           WHEN excluded.metadata_json = '{}' THEN entities.metadata_json
           ELSE excluded.metadata_json
         END,
         last_seen_at = excluded.last_seen_at,
         updated_at = excluded.updated_at`,
    ).bind(
      id(), entity.type, entity.address, json(entity.metadata ?? {}),
      timestamp, timestamp, timestamp, timestamp,
    ));
  }

  statements.push(db.prepare(
    `INSERT OR IGNORE INTO methodology_versions
      (version, description, configuration_json, created_at)
     VALUES (?, ?, ?, ?)`,
  ).bind(
    input.methodologyVersion,
    input.methodologyDescription ?? "Rogue Police evidence-led investigation methodology.",
    json(input.methodologyConfiguration ?? {}),
    timestamp,
  ));

  statements.push(db.prepare(
    `INSERT INTO investigations
      (id, subject_entity_id, status, verdict, risk_score, confidence, coverage, methodology_version, started_at, completed_at, created_at, updated_at)
     VALUES (?, (SELECT id FROM entities WHERE chain = 'solana' AND entity_type = ? AND address = ?), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(
    investigationId,
    ...entityBindings(input.subject),
    input.status,
    input.assessment.verdict,
    input.assessment.riskScore,
    input.assessment.confidence,
    input.assessment.coverage,
    input.methodologyVersion,
    timestamp,
    input.status === "complete" || input.status === "partial" ? timestamp : null,
    timestamp,
    timestamp,
  ));

  input.observations.forEach((observation, index) => {
    statements.push(db.prepare(
      `INSERT INTO observations
        (id, entity_id, investigation_id, provider, endpoint, event_at, retrieved_at, payload_json, pagination_json, completeness, request_fingerprint, created_at)
       VALUES (?, (SELECT id FROM entities WHERE chain = 'solana' AND entity_type = ? AND address = ?), ?, 'coingecko', ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      observationIds[index],
      ...entityBindings(observation.entity),
      investigationId,
      observation.endpoint,
      observation.eventAt ?? null,
      observation.retrievedAt ?? timestamp,
      json(observation.payload),
      json(observation.pagination ?? {}),
      observation.completeness,
      observation.requestFingerprint ?? null,
      timestamp,
    ));
  });

  input.evidence.forEach((item, index) => {
    const relatedEntity = item.entity ?? input.subject;
    const observationId = item.observationIndex === undefined
      ? item.observationId ?? null
      : observationIds[item.observationIndex];
    statements.push(db.prepare(
      `INSERT INTO evidence
        (id, investigation_id, entity_id, observation_id, evidence_class, polarity, status, dependency_key, domain, severity, confidence, coverage, recency, critical, title, detail, methodology_version, created_at)
       VALUES (?, ?, (SELECT id FROM entities WHERE chain = 'solana' AND entity_type = ? AND address = ?), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      evidenceIds[index],
      investigationId,
      ...entityBindings(relatedEntity),
      observationId,
      item.finding.evidenceClass,
      item.finding.polarity,
      item.finding.status,
      item.finding.dependencyKey,
      item.finding.domain,
      item.finding.severity,
      item.finding.confidence,
      item.finding.coverage,
      item.finding.recency,
      item.finding.critical ? 1 : 0,
      item.title,
      item.detail,
      input.methodologyVersion,
      timestamp,
    ));
    if (item.entity && entityKey(item.entity) !== entityKey(input.subject)) {
      const observedAt = item.observationIndex === undefined
        ? null
        : input.observations[item.observationIndex].eventAt ?? null;
      statements.push(db.prepare(
        `INSERT INTO evidence_links
          (id, evidence_id, related_entity_id, relationship_type, direction, confidence, provenance_json, observed_at, created_at)
         VALUES (?, ?, (SELECT id FROM entities WHERE chain = 'solana' AND entity_type = ? AND address = ?), ?, ?, ?, ?, ?, ?)`,
      ).bind(
        id(),
        evidenceIds[index],
        ...entityBindings(item.entity),
        item.relationshipType ?? "investigation_subject_to_related_entity",
        item.direction ?? "outbound",
        item.finding.confidence,
        json({
          findingId: item.finding.id,
          observationId,
          methodologyVersion: input.methodologyVersion,
        }),
        observedAt,
        timestamp,
      ));
    }
  });

  input.findings.forEach((finding) => {
    statements.push(db.prepare(
      `INSERT INTO findings
        (id, investigation_id, domain, title, status, summary, evidence_ids_json, counter_evidence_ids_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      id(),
      investigationId,
      finding.domain,
      finding.title,
      finding.status,
      finding.summary,
      json(finding.evidenceIndexes.map((index) => evidenceIds[index])),
      json(finding.counterEvidenceIndexes.map((index) => evidenceIds[index])),
      timestamp,
    ));
  });

  statements.push(db.prepare(
    `INSERT INTO investigation_snapshots
      (id, investigation_id, snapshot_number, verdict, risk_score, confidence, coverage, payload_json, methodology_version, created_at)
     VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(
    snapshotId,
    investigationId,
    input.assessment.verdict,
    input.assessment.riskScore,
    input.assessment.confidence,
    input.assessment.coverage,
    json(input.report ? { assessment: input.assessment, report: input.report } : input.assessment),
    input.methodologyVersion,
    timestamp,
  ));

  statements.push(db.prepare(
    `INSERT INTO audit_events
      (id, investigation_id, action, actor_id, payload_json, created_at)
     VALUES (?, ?, 'investigation.persisted', ?, json_object(
       'subjectEntityId', (SELECT id FROM entities WHERE chain = 'solana' AND entity_type = ? AND address = ?),
       'observationCount', ?,
       'evidenceCount', ?,
       'findingCount', ?,
       'methodologyVersion', ?
     ), ?)`,
  ).bind(
    id(),
    investigationId,
    input.actorId ?? null,
    input.subject.type,
    input.subject.address,
    observationIds.length,
    evidenceIds.length,
    input.findings.length,
    input.methodologyVersion,
    timestamp,
  ));

  const results = await db.batch(statements);
  if (results.length !== statements.length || results.some((result) => !result.success)) {
    throw new Error("D1 batch did not commit every investigation record.");
  }

  const subject = await db.prepare(
    "SELECT id FROM entities WHERE chain = 'solana' AND entity_type = ? AND address = ? LIMIT 1",
  ).bind(input.subject.type, input.subject.address).first<{ id: string }>();
  if (!subject?.id) throw new Error("Investigation committed but subject entity could not be resolved.");
  return { investigationId, subjectEntityId: subject.id, snapshotId, observationIds, evidenceIds };
}

export function isSupportedEvidenceClass(value: string): value is EvidenceClass {
  return value === "observed" || value === "derived" || value === "hypothesis" || value === "annotation";
}

export function isSupportedPolarity(value: string): value is EvidencePolarity {
  return value === "risk" || value === "reassuring" || value === "neutral";
}


export interface InvestigationRecord {
  investigation: Record<string, unknown>;
  subject: Record<string, unknown>;
  observations: Array<Record<string, unknown>>;
  evidence: Array<Record<string, unknown>>;
  evidenceLinks: Array<Record<string, unknown>>;
  findings: Array<Record<string, unknown>>;
  snapshots: Array<Record<string, unknown>>;
  auditEvents: Array<Record<string, unknown>>;
}

function parseJsonColumn(value: unknown): unknown {
  if (typeof value !== "string") return value ?? null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export async function getInvestigationCase(
  db: D1Database,
  investigationId: string,
): Promise<InvestigationRecord | null> {
  assertText(investigationId, "investigation ID", 80);
  const investigation = await db.prepare(
    "SELECT * FROM investigations WHERE id = ? LIMIT 1",
  ).bind(investigationId).first<Record<string, unknown>>();
  if (!investigation) return null;

  const subject = await db.prepare(
    `SELECT e.* FROM entities e
     JOIN investigations i ON i.subject_entity_id = e.id
     WHERE i.id = ? LIMIT 1`,
  ).bind(investigationId).first<Record<string, unknown>>();
  if (!subject) return null;

  const [observationsResult, evidenceResult, linksResult, findingsResult, snapshotsResult, auditResult] = await Promise.all([
    db.prepare(
      `SELECT DISTINCT o.* FROM observations o
       LEFT JOIN evidence ev ON ev.observation_id = o.id
       WHERE o.investigation_id = ?
       ORDER BY o.retrieved_at ASC`,
    ).bind(investigationId).all<Record<string, unknown>>(),
    db.prepare("SELECT * FROM evidence WHERE investigation_id = ? ORDER BY created_at ASC").bind(investigationId).all<Record<string, unknown>>(),
    db.prepare(
      `SELECT l.*, e.entity_type AS related_entity_type, e.address AS related_entity_address
       FROM evidence_links l
       JOIN evidence ev ON ev.id = l.evidence_id
       JOIN entities e ON e.id = l.related_entity_id
       WHERE ev.investigation_id = ? ORDER BY l.created_at ASC`,
    ).bind(investigationId).all<Record<string, unknown>>(),
    db.prepare("SELECT * FROM findings WHERE investigation_id = ? ORDER BY created_at ASC").bind(investigationId).all<Record<string, unknown>>(),
    db.prepare("SELECT * FROM investigation_snapshots WHERE investigation_id = ? ORDER BY snapshot_number ASC").bind(investigationId).all<Record<string, unknown>>(),
    db.prepare("SELECT * FROM audit_events WHERE investigation_id = ? ORDER BY created_at ASC").bind(investigationId).all<Record<string, unknown>>(),
  ]);

  return {
    investigation,
    subject: { ...subject, metadata: parseJsonColumn(subject.metadata_json) },
    observations: (observationsResult.results ?? []).map((row) => ({
      ...row,
      payload: parseJsonColumn(row.payload_json),
      pagination: parseJsonColumn(row.pagination_json),
    })),
    evidence: (evidenceResult.results ?? []).map((row) => row),
    evidenceLinks: (linksResult.results ?? []).map((row) => ({
      ...row,
      provenance: parseJsonColumn(row.provenance_json),
    })),
    findings: (findingsResult.results ?? []).map((row) => ({
      ...row,
      evidenceIds: parseJsonColumn(row.evidence_ids_json),
      counterEvidenceIds: parseJsonColumn(row.counter_evidence_ids_json),
    })),
    snapshots: (snapshotsResult.results ?? []).map((row) => ({
      ...row,
      payload: parseJsonColumn(row.payload_json),
    })),
    auditEvents: (auditResult.results ?? []).map((row) => ({
      ...row,
      payload: parseJsonColumn(row.payload_json),
    })),
  };
}


export async function listInvestigationCases(
  db: D1Database,
  actorId: string,
  limit = 20,
): Promise<Array<Record<string, unknown>>> {
  assertText(actorId, "actor ID", 80);
  const safeLimit = Math.min(100, Math.max(1, Math.floor(limit)));
  const result = await db.prepare(
    `SELECT
       i.id,
       i.status,
       i.verdict,
       i.risk_score,
       i.confidence,
       i.coverage,
       i.methodology_version,
       i.created_at,
       i.completed_at,
       e.entity_type AS subject_type,
       e.address AS subject_address,
       e.metadata_json AS subject_metadata_json
     FROM investigations i
     JOIN entities e ON e.id = i.subject_entity_id
     WHERE EXISTS (
       SELECT 1 FROM audit_events a
       WHERE a.investigation_id = i.id
         AND a.actor_id = ?
         AND a.action = 'investigation.persisted'
     )
     ORDER BY i.created_at DESC
     LIMIT ?`,
  ).bind(actorId, safeLimit).all<Record<string, unknown>>();
  return (result.results ?? []).map((row) => ({
    ...row,
    subjectMetadata: parseJsonColumn(row.subject_metadata_json),
  }));
}


export interface WalletGraphConnection {
  investigationId: string;
  subjectType: "token" | "wallet" | "pool";
  subjectAddress: string;
  subjectName: string | null;
  subjectSymbol: string | null;
  verdict: string | null;
  confidence: string | null;
  coverage: number | null;
  createdAt: string;
  relationships: Array<{
    evidenceId: string;
    relationshipType: string;
    direction: string;
    relationshipConfidence: number;
    observedAt: string | null;
    evidenceTitle: string;
    evidenceDetail: string;
    evidenceClass: string;
    polarity: string;
    evidenceConfidence: number;
    sourceEndpoint: string | null;
    retrievedAt: string | null;
  }>;
}

export interface WalletGraphRecord {
  walletAddress: string;
  connectionCount: number;
  connections: WalletGraphConnection[];
  interpretation: string;
}

/**
 * Returns only graph edges attached to investigations owned by actorId.
 * Connections are observed relationships, not ownership or wrongdoing claims.
 */
export async function getWalletGraph(
  db: D1Database,
  walletAddress: string,
  actorId: string,
  limit = 100,
): Promise<WalletGraphRecord> {
  assertText(walletAddress, "wallet address", 128);
  assertText(actorId, "actor ID", 80);
  const safeLimit = Math.min(200, Math.max(1, Math.floor(limit)));
  const result = await db.prepare(
    `SELECT
       i.id AS investigation_id,
       i.verdict,
       i.confidence AS investigation_confidence,
       i.coverage AS investigation_coverage,
       i.created_at AS investigation_created_at,
       subject.entity_type AS subject_type,
       subject.address AS subject_address,
       subject.metadata_json AS subject_metadata_json,
       l.id AS relationship_id,
       l.relationship_type,
       l.direction,
       l.confidence AS relationship_confidence,
       l.observed_at,
       ev.id AS evidence_id,
       ev.title AS evidence_title,
       ev.detail AS evidence_detail,
       ev.evidence_class,
       ev.polarity,
       ev.confidence AS evidence_confidence,
       o.endpoint AS source_endpoint,
       o.retrieved_at AS source_retrieved_at
     FROM entities wallet
     JOIN evidence_links l ON l.related_entity_id = wallet.id
     JOIN evidence ev ON ev.id = l.evidence_id
     JOIN investigations i ON i.id = ev.investigation_id
     JOIN audit_events a
       ON a.investigation_id = i.id
       AND a.actor_id = ?
       AND a.action = 'investigation.persisted'
     JOIN entities subject ON subject.id = i.subject_entity_id
     LEFT JOIN observations o ON o.id = ev.observation_id
     WHERE wallet.chain = 'solana'
       AND wallet.entity_type = 'wallet'
       AND wallet.address = ?
     ORDER BY i.created_at DESC, l.created_at DESC
     LIMIT ?`,
  ).bind(actorId, walletAddress, safeLimit).all<Record<string, unknown>>();

  const grouped = new Map<string, WalletGraphConnection>();
  for (const row of result.results ?? []) {
    const investigationId = String(row.investigation_id ?? "");
    if (!investigationId) continue;
    let connection = grouped.get(investigationId);
    if (!connection) {
      const metadata = parseJsonColumn(row.subject_metadata_json);
      const subjectMetadata = metadata !== null && typeof metadata === "object" && !Array.isArray(metadata)
        ? metadata as Record<string, unknown>
        : {};
      connection = {
        investigationId,
        subjectType: row.subject_type === "wallet" || row.subject_type === "pool" ? row.subject_type : "token",
        subjectAddress: String(row.subject_address ?? ""),
        subjectName: typeof subjectMetadata.name === "string" ? subjectMetadata.name : null,
        subjectSymbol: typeof subjectMetadata.symbol === "string" ? subjectMetadata.symbol : null,
        verdict: typeof row.verdict === "string" ? row.verdict : null,
        confidence: typeof row.investigation_confidence === "string" ? row.investigation_confidence : null,
        coverage: typeof row.investigation_coverage === "number" ? row.investigation_coverage : null,
        createdAt: String(row.investigation_created_at ?? ""),
        relationships: [],
      };
      grouped.set(investigationId, connection);
    }
    if (typeof row.evidence_id === "string" && !connection.relationships.some((item) => item.evidenceId === row.evidence_id)) {
      connection.relationships.push({
        evidenceId: row.evidence_id,
        relationshipType: String(row.relationship_type ?? "related"),
        direction: String(row.direction ?? "outbound"),
        relationshipConfidence: typeof row.relationship_confidence === "number" ? row.relationship_confidence : 0,
        observedAt: typeof row.observed_at === "string" ? row.observed_at : null,
        evidenceTitle: String(row.evidence_title ?? "Observed relationship"),
        evidenceDetail: String(row.evidence_detail ?? ""),
        evidenceClass: String(row.evidence_class ?? "observed"),
        polarity: String(row.polarity ?? "neutral"),
        evidenceConfidence: typeof row.evidence_confidence === "number" ? row.evidence_confidence : 0,
        sourceEndpoint: typeof row.source_endpoint === "string" ? row.source_endpoint : null,
        retrievedAt: typeof row.source_retrieved_at === "string" ? row.source_retrieved_at : null,
      });
    }
  }

  const connections = [...grouped.values()];
  return {
    walletAddress,
    connectionCount: connections.length,
    connections,
    interpretation: "Connections are limited to this browser session's saved investigations and reflect CoinGecko-observed relationships only. They do not establish beneficial ownership, common control, coordination, intent or wrongdoing.",
  };
}


export interface TokenHistoryMetrics {
  priceUsd: number | null;
  marketCapUsd: number | null;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  tradeCount: number | null;
  uniqueTraders: number | null;
  uniquePools: number | null;
  providerFlaggedAnomalousTrades: number | null;
  relatedWallets: number | null;
  top10HolderConcentrationPct: number | null;
}

export interface TokenHistoryEntry {
  investigationId: string;
  verdict: string | null;
  riskScore: number | null;
  confidence: string | null;
  coverage: number | null;
  methodologyVersion: string;
  createdAt: string;
  snapshotNumber: number | null;
  snapshotCreatedAt: string | null;
  metrics: TokenHistoryMetrics;
}

export interface TokenHistoryRecord {
  tokenAddress: string;
  entryCount: number;
  entries: TokenHistoryEntry[];
  change: {
    methodologyComparable: boolean | null;
    verdictChanged: boolean | null;
    riskScoreDelta: number | null;
    coverageDelta: number | null;
    metrics: {
      priceChangePct: number | null;
      marketCapDeltaUsd: number | null;
      liquidityDeltaUsd: number | null;
      volume24hDeltaUsd: number | null;
      tradeCountDelta: number | null;
      uniqueTradersDelta: number | null;
      uniquePoolsDelta: number | null;
      anomalyFlagDelta: number | null;
      relatedWalletsDelta: number | null;
      top10HolderConcentrationDeltaPct: number | null;
    };
  };
  interpretation: string;
}

/** Returns only prior token cases owned by actorId, newest first. */
export async function getTokenHistory(
  db: D1Database,
  tokenAddress: string,
  actorId: string,
  limit = 20,
): Promise<TokenHistoryRecord> {
  assertText(tokenAddress, "token address", 128);
  assertText(actorId, "actor ID", 80);
  const safeLimit = Number.isFinite(limit) ? Math.min(100, Math.max(1, Math.floor(limit))) : 20;
  const result = await db.prepare(
    `SELECT
       i.id AS investigation_id,
       i.verdict,
       i.risk_score,
       i.confidence,
       i.coverage,
       i.methodology_version,
       i.created_at,
       s.snapshot_number,
       s.created_at AS snapshot_created_at,
       s.payload_json AS snapshot_payload_json,
       s.risk_score AS snapshot_risk_score,
       s.coverage AS snapshot_coverage,
       s.verdict AS snapshot_verdict
     FROM investigations i
     JOIN entities token ON token.id = i.subject_entity_id
     LEFT JOIN investigation_snapshots s
       ON s.investigation_id = i.id
       AND s.snapshot_number = (
         SELECT MAX(s2.snapshot_number)
         FROM investigation_snapshots s2
         WHERE s2.investigation_id = i.id
       )
     WHERE token.chain = 'solana'
       AND token.entity_type = 'token'
       AND token.address = ?
       AND EXISTS (
         SELECT 1 FROM audit_events a
         WHERE a.investigation_id = i.id
           AND a.actor_id = ?
           AND a.action = 'investigation.persisted'
       )
     ORDER BY i.created_at DESC
     LIMIT ?`,
  ).bind(tokenAddress, actorId, safeLimit).all<Record<string, unknown>>();

  const entries: TokenHistoryEntry[] = (result.results ?? []).map((row) => {
    const snapshotPayload = parseJsonColumn(row.snapshot_payload_json);
    const payload = snapshotPayload !== null && typeof snapshotPayload === "object" && !Array.isArray(snapshotPayload)
      ? snapshotPayload as Record<string, unknown>
      : {};
    const reportValue = payload.report;
    const report = reportValue !== null && typeof reportValue === "object" && !Array.isArray(reportValue)
      ? reportValue as Record<string, unknown>
      : {};
    const tokenValue = report.token;
    const token = tokenValue !== null && typeof tokenValue === "object" && !Array.isArray(tokenValue)
      ? tokenValue as Record<string, unknown>
      : {};
    const activityValue = report.activity;
    const activity = activityValue !== null && typeof activityValue === "object" && !Array.isArray(activityValue)
      ? activityValue as Record<string, unknown>
      : {};
    const metric = (value: unknown): number | null => {
      if (typeof value === "number" && Number.isFinite(value)) return value;
      if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
      return null;
    };
    return {
      investigationId: String(row.investigation_id ?? ""),
      verdict: typeof row.snapshot_verdict === "string" ? row.snapshot_verdict : typeof row.verdict === "string" ? row.verdict : null,
      riskScore: typeof row.snapshot_risk_score === "number" ? row.snapshot_risk_score : typeof row.risk_score === "number" ? row.risk_score : null,
      confidence: typeof row.confidence === "string" ? row.confidence : null,
      coverage: typeof row.snapshot_coverage === "number" ? row.snapshot_coverage : typeof row.coverage === "number" ? row.coverage : null,
      methodologyVersion: String(row.methodology_version ?? ""),
      createdAt: String(row.created_at ?? ""),
      snapshotNumber: typeof row.snapshot_number === "number" ? row.snapshot_number : null,
      snapshotCreatedAt: typeof row.snapshot_created_at === "string" ? row.snapshot_created_at : null,
      metrics: {
        priceUsd: metric(token.priceUsd),
        marketCapUsd: metric(token.marketCapUsd),
        liquidityUsd: metric(token.liquidityUsd),
        volume24hUsd: metric(token.volume24hUsd),
        tradeCount: metric(activity.tradeCount),
        uniqueTraders: metric(activity.uniqueTraders),
        uniquePools: metric(activity.uniquePools),
        providerFlaggedAnomalousTrades: metric(activity.providerFlaggedAnomalousTrades),
        relatedWallets: metric(report.relatedWallets),
        top10HolderConcentrationPct: metric(token.top10HolderConcentrationPct),
      },
    };
  });
  const latest = entries[0];
  const previous = entries[1];
  const methodologyComparable = latest && previous
    ? latest.methodologyVersion === previous.methodologyVersion
    : null;
  const delta = (current: number | null, prior: number | null): number | null =>
    current !== null && prior !== null ? Number((current - prior).toFixed(4)) : null;
  const priceChangePct = latest?.metrics.priceUsd !== null && latest?.metrics.priceUsd !== undefined &&
    previous?.metrics.priceUsd !== null && previous?.metrics.priceUsd !== undefined && previous.metrics.priceUsd > 0
    ? Number(((latest.metrics.priceUsd - previous.metrics.priceUsd) / previous.metrics.priceUsd * 100).toFixed(2))
    : null;
  return {
    tokenAddress,
    entryCount: entries.length,
    entries,
    change: {
      methodologyComparable,
      verdictChanged: methodologyComparable
        ? latest.verdict !== previous.verdict
        : null,
      riskScoreDelta: methodologyComparable &&
        latest.riskScore !== null && latest.riskScore !== undefined &&
        previous.riskScore !== null && previous.riskScore !== undefined
        ? latest.riskScore - previous.riskScore
        : null,
      coverageDelta: methodologyComparable &&
        latest.coverage !== null && latest.coverage !== undefined &&
        previous.coverage !== null && previous.coverage !== undefined
        ? Number((latest.coverage - previous.coverage).toFixed(3))
        : null,
      metrics: {
        priceChangePct,
        marketCapDeltaUsd: latest && previous ? delta(latest.metrics.marketCapUsd, previous.metrics.marketCapUsd) : null,
        liquidityDeltaUsd: latest && previous ? delta(latest.metrics.liquidityUsd, previous.metrics.liquidityUsd) : null,
        volume24hDeltaUsd: latest && previous ? delta(latest.metrics.volume24hUsd, previous.metrics.volume24hUsd) : null,
        tradeCountDelta: latest && previous ? delta(latest.metrics.tradeCount, previous.metrics.tradeCount) : null,
        uniqueTradersDelta: latest && previous ? delta(latest.metrics.uniqueTraders, previous.metrics.uniqueTraders) : null,
        uniquePoolsDelta: latest && previous ? delta(latest.metrics.uniquePools, previous.metrics.uniquePools) : null,
        anomalyFlagDelta: latest && previous ? delta(latest.metrics.providerFlaggedAnomalousTrades, previous.metrics.providerFlaggedAnomalousTrades) : null,
        relatedWalletsDelta: latest && previous ? delta(latest.metrics.relatedWallets, previous.metrics.relatedWallets) : null,
        top10HolderConcentrationDeltaPct: latest && previous
          ? delta(latest.metrics.top10HolderConcentrationPct, previous.metrics.top10HolderConcentrationPct)
          : null,
      },
    },
    interpretation: "This compares saved investigation snapshots for this browser session. Verdict, risk-score and coverage deltas are only calculated when the latest two cases use the same methodology version; changes are not a prediction of future price or risk.",
  };
}
