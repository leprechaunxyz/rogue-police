import { describe, expect, it, vi } from "vitest";
import { getTokenHistory, getWalletGraph, persistInvestigationCase, type D1Database, type D1PreparedStatement, type InvestigationCaseInput } from "./storage";

const sampleCase = (): InvestigationCaseInput => ({
  subject: { type: "token", address: "So11111111111111111111111111111111111111112", metadata: { symbol: "SOL" } },
  status: "complete",
  methodologyVersion: "rp-evidence-v1",
  assessment: {
    verdict: "CAUTION",
    riskScore: 38,
    confidence: "medium",
    coverage: 0.72,
    domains: [],
    criticalFindings: [],
    limitations: [],
    methodologyVersion: "rp-evidence-v1",
  },
  observations: [{
    entity: { type: "token", address: "So11111111111111111111111111111111111111112" },
    endpoint: "/onchain/networks/solana/tokens/{address}",
    payload: { data: { id: "solana_So111" } },
    completeness: "complete",
  }],
  evidence: [{
    observationIndex: 0,
    finding: {
      id: "finding-1",
      domain: "token",
      dependencyKey: "token-liquidity",
      severity: 55,
      confidence: 0.9,
      coverage: 0.8,
      recency: 1,
      polarity: "risk",
      status: "supported",
      evidenceClass: "derived",
    },
    title: "Thin liquidity",
    detail: "Observed pool liquidity is below the methodology threshold.",
  }],
  findings: [{
    domain: "token",
    title: "Liquidity risk",
    status: "supported",
    summary: "Pool depth is thin relative to the observed market.",
    evidenceIndexes: [0],
    counterEvidenceIndexes: [],
  }],
});

function fakeDatabase(entityIds = ["entity-token"], batchSuccess = true) {
  let firstIndex = 0;
  const prepared: Array<{ sql: string; values: unknown[] }> = [];
  const first = vi.fn(async () => ({ id: entityIds[firstIndex++] }));
  const all = vi.fn(async () => ({ success: true, results: [] }));
  const run = vi.fn(async () => ({ success: true }));
  const prepare = vi.fn((sql: string) => {
    const record = { sql, values: [] as unknown[] };
    const statement = {
      bind: vi.fn((...values: unknown[]) => {
        record.values = values;
        return statement;
      }),
      first,
      all,
      run,
    };
    prepared.push(record);
    return statement;
  });
  const batch = vi.fn(async (statements: D1PreparedStatement[]) =>
    statements.map(() => ({ success: batchSuccess })),
  );
  const db = { prepare, batch } as unknown as D1Database;
  return { db, batch, statement: { first }, prepared };
}

describe("persistInvestigationCase", () => {
  it("resolves the subject once and atomically persists all case records", async () => {
    const { db, batch, statement, prepared } = fakeDatabase();
    const result = await persistInvestigationCase(db, sampleCase());

    expect(result.subjectEntityId).toBe("entity-token");
    expect(result.investigationId).toBeTruthy();
    expect(result.snapshotId).toBeTruthy();
    expect(result.observationIds).toHaveLength(1);
    expect(result.evidenceIds).toHaveLength(1);
    expect(batch).toHaveBeenCalledOnce();
    expect(batch.mock.calls[0][0]).toHaveLength(8);
    expect(prepared[0]?.sql).toContain("INSERT INTO entities");
    expect(batch.mock.calls[0][0][0]).toBeDefined();
    const audit = prepared.find((item) => item.sql.includes("INSERT INTO audit_events"));
    expect(audit?.sql).toContain("json_object");
    expect(audit?.sql).toContain("'subjectEntityId'");
    expect(audit?.values).toContain("token");
    expect(audit?.values).toContain("So11111111111111111111111111111111111111112");
    expect(statement.first).toHaveBeenCalledOnce();
  });

  it("persists derived report data alongside the assessment in the immutable snapshot", async () => {
    const input = sampleCase();
    input.report = {
      wallet: { address: "11111111111111111111111111111111" },
      behavior: { buyCount: 2, sellCount: 1 },
    };
    const { db, prepared } = fakeDatabase();

    await persistInvestigationCase(db, input);

    const snapshot = prepared.find((item) => item.sql.includes("INSERT INTO investigation_snapshots"));
    expect(snapshot).toBeTruthy();
    const payload = JSON.parse(String(snapshot?.values[6]));
    expect(payload.assessment).toEqual(input.assessment);
    expect(payload.report).toEqual(input.report);
  });

  it("resolves each distinct related entity before writing evidence", async () => {
    const input = sampleCase();
    input.evidence[0].entity = { type: "wallet", address: "11111111111111111111111111111111" };
    const { db, batch, statement, prepared } = fakeDatabase(["entity-token"]);
    const result = await persistInvestigationCase(db, input);

    expect(result.subjectEntityId).toBe("entity-token");
    expect(statement.first).toHaveBeenCalledOnce();
    expect(batch).toHaveBeenCalledOnce();
    expect(batch.mock.calls[0][0]).toHaveLength(10);
    expect(prepared.filter((item) => item.sql.includes("INSERT INTO entities"))).toHaveLength(2);
  });

  it("rejects invalid observation references before any D1 writes", async () => {
    const input = sampleCase();
    input.evidence[0].observationIndex = 9;
    const { db, batch, statement } = fakeDatabase();

    await expect(persistInvestigationCase(db, input)).rejects.toThrow("invalid observation index");
    expect(statement.first).not.toHaveBeenCalled();
    expect(batch).not.toHaveBeenCalled();
  });

  it("rejects external observation IDs that could cross investigation boundaries", async () => {
    const input = sampleCase();
    input.evidence[0].observationIndex = undefined;
    input.evidence[0].observationId = "observation-from-another-case";
    const { db, batch, statement } = fakeDatabase();

    await expect(persistInvestigationCase(db, input)).rejects.toThrow(
      "Evidence must reference an observation from the current investigation.",
    );
    expect(statement.first).not.toHaveBeenCalled();
    expect(batch).not.toHaveBeenCalled();
  });

  it("rejects invalid finding evidence references before any D1 writes", async () => {
    const input = sampleCase();
    input.findings[0].evidenceIndexes = [7];
    const { db, batch, statement } = fakeDatabase();

    await expect(persistInvestigationCase(db, input)).rejects.toThrow("invalid evidence index");
    expect(statement.first).not.toHaveBeenCalled();
    expect(batch).not.toHaveBeenCalled();
  });

  it("keeps entity upserts inside the failed case transaction", async () => {
    const { db, batch, statement, prepared } = fakeDatabase(["entity-token"], false);
    await expect(persistInvestigationCase(db, sampleCase())).rejects.toThrow("did not commit every investigation record");
    expect(prepared[0]?.sql).toContain("INSERT INTO entities");
    expect(batch).toHaveBeenCalledOnce();
    expect(statement.first).not.toHaveBeenCalled();
  });

  it("writes provenance-backed evidence links for related wallet entities", async () => {
    const input = sampleCase();
    input.evidence[0].entity = {
      type: "wallet",
      address: "11111111111111111111111111111111",
    };
    input.evidence[0].relationshipType = "top_holder";
    input.evidence[0].direction = "outbound";
    const { db, prepared, batch } = fakeDatabase(["entity-token"]);

    const result = await persistInvestigationCase(db, input);

    const link = prepared.find((item) => item.sql.includes("INSERT INTO evidence_links"));
    expect(link).toBeTruthy();
    expect(link?.values[1]).toBe(result.evidenceIds[0]);
    expect(link?.values[2]).toBe("wallet");
    expect(link?.values[3]).toBe("11111111111111111111111111111111");
    expect(link?.values[4]).toBe("top_holder");
    expect(link?.values[5]).toBe("outbound");
    expect(JSON.parse(String(link?.values[7]))).toMatchObject({
      findingId: "finding-1",
      observationId: result.observationIds[0],
      methodologyVersion: "rp-evidence-v1",
    });
    expect(batch).toHaveBeenCalledOnce();
  });

  it("rejects out-of-range evidence metrics before resolving entities", async () => {
    const input = sampleCase();
    input.evidence[0].finding.confidence = 1.2;
    const { db, batch, statement } = fakeDatabase();

    await expect(persistInvestigationCase(db, input)).rejects.toThrow(
      "Evidence metrics are outside their allowed ranges.",
    );
    expect(statement.first).not.toHaveBeenCalled();
    expect(batch).not.toHaveBeenCalled();
  });

  it("rejects oversized observation payloads before resolving entities", async () => {
    const input = sampleCase();
    input.observations[0].payload = { blob: "x".repeat(1_100_000) };
    const { db, batch, statement } = fakeDatabase();

    await expect(persistInvestigationCase(db, input)).rejects.toThrow(
      "Observation payload exceeds the 1048576-byte storage limit.",
    );
    expect(statement.first).not.toHaveBeenCalled();
    expect(batch).not.toHaveBeenCalled();
  });

});

describe("getWalletGraph", () => {
  it("groups provenance-linked cross-token relationships and scopes results to the actor", async () => {
    const wallet = "11111111111111111111111111111111";
    const rows = [
      {
        investigation_id: "case-1",
        verdict: "CAUTION",
        investigation_confidence: "medium",
        investigation_coverage: 0.7,
        investigation_created_at: "2026-12-11T10:00:00.000Z",
        subject_type: "token",
        subject_address: "So11111111111111111111111111111111111111112",
        subject_metadata_json: JSON.stringify({ name: "Wrapped SOL", symbol: "SOL" }),
        evidence_id: "evidence-1",
        relationship_type: "traded_token",
        direction: "bidirectional",
        relationship_confidence: 0.95,
        observed_at: null,
        evidence_title: "Observed token trader #1",
        evidence_detail: "CoinGecko observed this address in token trades.",
        evidence_class: "observed",
        polarity: "neutral",
        evidence_confidence: 0.95,
        source_endpoint: "/onchain/networks/solana/tokens/So111/trades",
        source_retrieved_at: "2026-12-11T10:00:00.000Z",
      },
      {
        investigation_id: "case-1",
        verdict: "CAUTION",
        investigation_confidence: "medium",
        investigation_coverage: 0.7,
        investigation_created_at: "2026-12-11T10:00:00.000Z",
        subject_type: "token",
        subject_address: "So11111111111111111111111111111111111111112",
        subject_metadata_json: JSON.stringify({ name: "Wrapped SOL", symbol: "SOL" }),
        evidence_id: "evidence-2",
        relationship_type: "top_holder",
        direction: "outbound",
        relationship_confidence: 0.9,
        observed_at: null,
        evidence_title: "Top holder #1",
        evidence_detail: "CoinGecko observed this address in holder data.",
        evidence_class: "observed",
        polarity: "neutral",
        evidence_confidence: 0.9,
        source_endpoint: "/onchain/networks/solana/tokens/So111/top_holders",
        source_retrieved_at: "2026-12-11T10:00:00.000Z",
      },
    ];
    let bound: unknown[] = [];
    let sql = "";
    const statement = {
      bind: vi.fn((...values: unknown[]) => { bound = values; return statement; }),
      all: vi.fn(async () => ({ success: true, results: rows })),
      first: vi.fn(async () => null),
      run: vi.fn(async () => ({ success: true })),
    };
    const db = {
      prepare: vi.fn((query: string) => { sql = query; return statement; }),
      batch: vi.fn(async () => []),
    } as unknown as D1Database;

    const result = await getWalletGraph(db, wallet, "test-client-1234567890", 999);

    expect(bound).toEqual(["test-client-1234567890", wallet, 200]);
    expect(sql).toContain("a.actor_id = ?");
    expect(sql).toContain("a.action = 'investigation.persisted'");
    expect(result.connectionCount).toBe(1);
    expect(result.connections[0].subjectName).toBe("Wrapped SOL");
    expect(result.connections[0].subjectSymbol).toBe("SOL");
    expect(result.connections[0].relationships).toHaveLength(2);
    expect(result.connections[0].relationships[0].sourceEndpoint).toContain("/trades");
    expect(result.interpretation).toContain("do not establish beneficial ownership");
  });
});


describe("getTokenHistory", () => {
  it("withholds deltas when saved cases use different methodology versions", async () => {
    const rows = [
      {
        investigation_id: "case-new", verdict: "HIGH RISK", risk_score: 70, confidence: "high",
        coverage: 0.8, methodology_version: "rp-evidence-v2", created_at: "2026-12-11T12:00:00.000Z",
        snapshot_number: 1, snapshot_created_at: "2026-12-11T12:00:00.000Z",
        snapshot_risk_score: 70, snapshot_coverage: 0.8, snapshot_verdict: "HIGH RISK",
      },
      {
        investigation_id: "case-old", verdict: "CAUTION", risk_score: 35, confidence: "medium",
        coverage: 0.6, methodology_version: "rp-evidence-v1", created_at: "2026-12-10T12:00:00.000Z",
        snapshot_number: 1, snapshot_created_at: "2026-12-10T12:00:00.000Z",
        snapshot_risk_score: 35, snapshot_coverage: 0.6, snapshot_verdict: "CAUTION",
      },
    ];
    const statement = {
      bind: vi.fn(() => statement),
      all: vi.fn(async () => ({ success: true, results: rows })),
      first: vi.fn(async () => null),
      run: vi.fn(async () => ({ success: true })),
    };
    const db = {
      prepare: vi.fn(() => statement),
      batch: vi.fn(async () => []),
    } as unknown as D1Database;

    const result = await getTokenHistory(db, "So11111111111111111111111111111111111111112", "test-client-1234567890");

    expect(result.change.methodologyComparable).toBe(false);
    expect(result.change.verdictChanged).toBeNull();
    expect(result.change.riskScoreDelta).toBeNull();
    expect(result.change.coverageDelta).toBeNull();
  });

  it("compares the latest two saved snapshots within the current actor scope", async () => {
    const rows = [
      {
        investigation_id: "case-new",
        verdict: "HIGH RISK",
        risk_score: 65,
        confidence: "high",
        coverage: 0.82,
        methodology_version: "rp-evidence-v2",
        created_at: "2026-12-11T12:00:00.000Z",
        snapshot_number: 1,
        snapshot_created_at: "2026-12-11T12:00:00.000Z",
        snapshot_risk_score: 65,
        snapshot_coverage: 0.82,
        snapshot_verdict: "HIGH RISK",
        snapshot_payload_json: JSON.stringify({ report: {
          token: { priceUsd: 2, marketCapUsd: 200, liquidityUsd: 100, volume24hUsd: 50, top10HolderConcentrationPct: 30 },
          activity: { tradeCount: 20, uniqueTraders: 10, uniquePools: 3, providerFlaggedAnomalousTrades: 1 },
          relatedWallets: 5,
        } }),
      },
      {
        investigation_id: "case-old",
        verdict: "CAUTION",
        risk_score: 40,
        confidence: "medium",
        coverage: 0.62,
        methodology_version: "rp-evidence-v2",
        created_at: "2026-12-10T12:00:00.000Z",
        snapshot_number: 1,
        snapshot_created_at: "2026-12-10T12:00:00.000Z",
        snapshot_risk_score: 40,
        snapshot_coverage: 0.62,
        snapshot_verdict: "CAUTION",
        snapshot_payload_json: JSON.stringify({ report: {
          token: { priceUsd: 1, marketCapUsd: 150, liquidityUsd: 80, volume24hUsd: 40, top10HolderConcentrationPct: 20 },
          activity: { tradeCount: 12, uniqueTraders: 8, uniquePools: 2, providerFlaggedAnomalousTrades: 0 },
          relatedWallets: 2,
        } }),
      },
    ];
    let bound: unknown[] = [];
    let sql = "";
    const statement = {
      bind: vi.fn((...values: unknown[]) => { bound = values; return statement; }),
      all: vi.fn(async () => ({ success: true, results: rows })),
      first: vi.fn(async () => null),
      run: vi.fn(async () => ({ success: true })),
    };
    const db = {
      prepare: vi.fn((query: string) => { sql = query; return statement; }),
      batch: vi.fn(async () => []),
    } as unknown as D1Database;

    const result = await getTokenHistory(
      db,
      "So11111111111111111111111111111111111111112",
      "test-client-1234567890",
      500,
    );

    expect(bound).toEqual([
      "So11111111111111111111111111111111111111112",
      "test-client-1234567890",
      100,
    ]);
    expect(sql).toContain("a.actor_id = ?");
    expect(result.entryCount).toBe(2);
    expect(result.change.methodologyComparable).toBe(true);
    expect(result.change.verdictChanged).toBe(true);
    expect(result.change.riskScoreDelta).toBe(25);
    expect(result.change.coverageDelta).toBe(0.2);
    expect(result.change.metrics.priceChangePct).toBe(100);
    expect(result.change.metrics.marketCapDeltaUsd).toBe(50);
    expect(result.change.metrics.liquidityDeltaUsd).toBe(20);
    expect(result.change.metrics.volume24hDeltaUsd).toBe(10);
    expect(result.change.metrics.tradeCountDelta).toBe(8);
    expect(result.change.metrics.uniqueTradersDelta).toBe(2);
    expect(result.change.metrics.uniquePoolsDelta).toBe(1);
    expect(result.change.metrics.anomalyFlagDelta).toBe(1);
    expect(result.change.metrics.relatedWalletsDelta).toBe(3);
    expect(result.change.metrics.top10HolderConcentrationDeltaPct).toBe(10);
    expect(result.interpretation).toContain("not a prediction");
  });
});
