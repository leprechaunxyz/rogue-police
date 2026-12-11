import type { Assessment, EvidenceClass, EvidencePolarity, EvidenceStatus, Finding } from "@rogue-police/forensics";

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
  entityAddress: string;
  entityType: EntityInput["type"];
  endpoint: string;
  eventAt?: string | null;
  retrievedAt?: string;
  payload: unknown;
  pagination?: Record<string, unknown>;
  completeness: "complete" | "partial" | "unknown" | "unavailable";
  requestFingerprint?: string | null;
}

export interface EvidenceInput {
  entityAddress?: string;
  observationId?: string;
  finding: Finding;
  title: string;
  detail: string;
}

export interface FindingInput {
  domain: string;
  title: string;
  status: EvidenceStatus;
  summary: string;
  evidenceIds: string[];
  counterEvidenceIds: string[];
}

export interface InvestigationCaseInput {
  subject: EntityInput;
  status: "queued" | "running" | "complete" | "partial" | "failed";
  assessment: Assessment;
  methodologyVersion: string;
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

function json(value: unknown): string {
  return JSON.stringify(value ?? null);
}

function assertText(value: string, field: string, max = 512): void {
  if (!value.trim() || value.length > max) throw new Error(`Invalid ${field}.`);
}

function assertJsonSize(value: unknown, field: string, maxBytes = 262_144): void {
  if (new TextEncoder().encode(json(value)).byteLength > maxBytes) {
    throw new Error(`${field} exceeds the ${maxBytes}-byte storage limit.`);
  }
}

/**
 * Persists a complete, provenance-linked investigation case.
 * Entity identity is resolved first; all case records are then committed
 * together in a D1 batch so an incomplete case is not silently published.
 */
export async function persistInvestigationCase(
  db: D1Database,
  input: InvestigationCaseInput,
): Promise<PersistedCase> {
  assertText(input.subject.address, "subject address", 128);
  assertText(input.methodologyVersion, "methodology version", 128);
  assertJsonSize(input.subject.metadata, "Entity metadata", 65_536);

  for (const observation of input.observations) {
    assertText(observation.entityAddress, "observation entity address", 128);
    assertText(observation.endpoint, "CoinGecko endpoint", 512);
    assertJsonSize(observation.payload, "Observation payload");
  }
  for (const evidence of input.evidence) {
    assertText(evidence.title, "evidence title");
    assertText(evidence.detail, "evidence detail", 8_192);
  }

  const timestamp = now();
  const subjectEntityId = id();
  const entityRow = await db.prepare(
    `INSERT INTO entities
      (id, chain, entity_type, address, metadata_json, first_seen_at, last_seen_at, created_at, updated_at)
     VALUES (?, 'solana', ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(chain, entity_type, address) DO UPDATE SET
       metadata_json = excluded.metadata_json,
       last_seen_at = excluded.last_seen_at,
       updated_at = excluded.updated_at
     RETURNING id`,
  ).bind(
    subjectEntityId,
    input.subject.type,
    input.subject.address,
    json(input.subject.metadata),
    timestamp,
    timestamp,
    timestamp,
    timestamp,
  ).first<{ id: string }>();

  if (!entityRow?.id) throw new Error("Could not resolve the subject entity.");
  const resolvedEntityId = entityRow.id;
  const investigationId = id();
  const snapshotId = id();
  const observationIds = input.observations.map(() => id());
  const evidenceIds = input.evidence.map(() => id());
  const statements: D1PreparedStatement[] = [];

  statements.push(db.prepare(
    `INSERT INTO investigations
      (id, subject_entity_id, status, verdict, risk_score, confidence, coverage, methodology_version, started_at, completed_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(
    investigationId,
    resolvedEntityId,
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
    const observationEntityId = observation.entityAddress === input.subject.address
      && observation.entityType === input.subject.type
      ? resolvedEntityId
      : id();
    if (observationEntityId !== resolvedEntityId) {
      statements.push(db.prepare(
        `INSERT INTO entities
          (id, chain, entity_type, address, metadata_json, first_seen_at, last_seen_at, created_at, updated_at)
         VALUES (?, 'solana', ?, ?, '{}', ?, ?, ?, ?)
         ON CONFLICT(chain, entity_type, address) DO UPDATE SET
           last_seen_at = excluded.last_seen_at,
           updated_at = excluded.updated_at`,
      ).bind(
        observationEntityId,
        observation.entityType,
        observation.entityAddress,
        timestamp,
        timestamp,
        timestamp,
        timestamp,
      ));
    }
    statements.push(db.prepare(
      `INSERT INTO observations
        (id, entity_id, provider, endpoint, event_at, retrieved_at, payload_json, pagination_json, completeness, request_fingerprint, created_at)
       VALUES (?, ?, 'coingecko', ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      observationIds[index],
      observationEntityId,
      observation.endpoint,
      observation.eventAt ?? null,
      observation.retrievedAt ?? timestamp,
      json(observation.payload),
      json(observation.pagination),
      observation.completeness,
      observation.requestFingerprint ?? null,
      timestamp,
    ));
  });

  input.evidence.forEach((item, index) => {
    const observationId = item.observationId ?? null;
    statements.push(db.prepare(
      `INSERT INTO evidence
        (id, investigation_id, entity_id, observation_id, evidence_class, polarity, status, dependency_key, domain, severity, confidence, coverage, recency, critical, title, detail, methodology_version, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      evidenceIds[index],
      investigationId,
      item.entityAddress === input.subject.address ? resolvedEntityId : null,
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
      json(finding.evidenceIds),
      json(finding.counterEvidenceIds),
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
    json(input.assessment),
    input.methodologyVersion,
    timestamp,
  ));

  statements.push(db.prepare(
    `INSERT INTO audit_events
      (id, investigation_id, action, actor_id, payload_json, created_at)
     VALUES (?, ?, 'investigation.persisted', ?, ?, ?)`,
  ).bind(
    id(),
    investigationId,
    input.actorId ?? null,
    json({
      subjectEntityId: resolvedEntityId,
      observationCount: observationIds.length,
      evidenceCount: evidenceIds.length,
      findingCount: input.findings.length,
      methodologyVersion: input.methodologyVersion,
    }),
    timestamp,
  ));

  const results = await db.batch(statements);
  if (results.some((result) => !result.success)) {
    throw new Error("D1 batch did not commit every investigation record.");
  }

  return { investigationId, subjectEntityId: resolvedEntityId, snapshotId, observationIds, evidenceIds };
}

export function isSupportedEvidenceClass(value: string): value is EvidenceClass {
  return value === "observed" || value === "derived" || value === "hypothesis" || value === "annotation";
}

export function isSupportedPolarity(value: string): value is EvidencePolarity {
  return value === "risk" || value === "reassuring" || value === "neutral";
}
