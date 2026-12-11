import { describe, expect, it, vi } from "vitest";
import { persistInvestigationCase, type D1Database, type D1PreparedStatement, type InvestigationCaseInput } from "./storage";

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
    const { db, batch, statement } = fakeDatabase();
    const result = await persistInvestigationCase(db, sampleCase());

    expect(result.subjectEntityId).toBe("entity-token");
    expect(result.investigationId).toBeTruthy();
    expect(result.snapshotId).toBeTruthy();
    expect(result.observationIds).toHaveLength(1);
    expect(result.evidenceIds).toHaveLength(1);
    expect(batch).toHaveBeenCalledOnce();
    expect(batch.mock.calls[0][0]).toHaveLength(7);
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
    const { db, batch, statement } = fakeDatabase(["entity-token", "entity-wallet"]);
    const result = await persistInvestigationCase(db, input);

    expect(result.subjectEntityId).toBe("entity-token");
    expect(statement.first).toHaveBeenCalledTimes(2);
    expect(batch).toHaveBeenCalledOnce();
    expect(batch.mock.calls[0][0]).toHaveLength(8);
  });

  it("rejects invalid observation references before any D1 writes", async () => {
    const input = sampleCase();
    input.evidence[0].observationIndex = 9;
    const { db, batch, statement } = fakeDatabase();

    await expect(persistInvestigationCase(db, input)).rejects.toThrow("invalid observation index");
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

  it("fails closed when D1 reports a partial batch failure", async () => {
    const { db } = fakeDatabase(["entity-token"], false);
    await expect(persistInvestigationCase(db, sampleCase())).rejects.toThrow("did not commit every investigation record");
  });
});
