import { describe, expect, it } from "vitest";
import { buildEvidenceReportMarkdown } from "./evidence-report";

describe("buildEvidenceReportMarkdown", () => {
  it("separates evidence findings from source observations and limitations", () => {
    const report = buildEvidenceReportMarkdown({
      investigation: { id: "case-123", created_at: "2026-12-14T10:00:00Z" },
      subject: { entity_type: "token", address: "MintAddress", metadata: { name: "Example", symbol: "EX" } },
      snapshots: [{ payload: { assessment: { verdict: "INSUFFICIENT DATA", confidence: "low", coverage: 0.6, limitations: ["Only a partial sample was returned."] } } }],
      evidence: [{
        id: "e-1", title: "Liquidity removal observed", domain: "liquidity",
        evidence_class: "observed", polarity: "risk", severity: 2, confidence: 0.8,
        detail: "A provider observation recorded a removal.", observation_id: "obs-1",
      }],
      evidenceLinks: [{ evidence_id: "e-1", related_entity_type: "wallet", related_entity_address: "WalletAddress" }],
      observations: [{ id: "obs-1", provider: "coingecko", endpoint: "/tokens/MintAddress/pools", event_at: "2026-12-13T10:00:00Z", retrieved_at: "2026-12-14T10:00:00Z", completeness: "partial", pagination: { pageCount: 2, hasMore: true } }],
    }, "2026-12-14T11:00:00Z");

    expect(report).toContain("RugDossier Evidence Report");
    expect(report).toContain("INSUFFICIENT DATA");
    expect(report).toContain("Liquidity removal observed");
    expect(report).toContain("Classification: observed");
    expect(report).toContain("Related wallet: [WalletAddress](<https://solscan.io/account/WalletAddress>)");
    expect(report).toContain("Source observation: coingecko /tokens/MintAddress/pools (partial)");
    expect(report).toContain("Source timestamp: 2026-12-13T10:00:00Z (event time)");
    expect(report).toContain("/tokens/MintAddress/pools");
    expect(report).toContain("pageCount=2; hasMore=true");
    expect(report).toContain("Only a partial sample was returned.");
    expect(report).toContain("No match or no detected pattern does not establish");
  });

  it("makes missing evidence and limitations explicit rather than implying a clean result", () => {
    const report = buildEvidenceReportMarkdown({
      investigation: { id: "empty-case" },
      subject: { entity_type: "wallet", address: "WalletAddress" },
      snapshots: [{ payload: { assessment: { verdict: "INSUFFICIENT DATA", confidence: "insufficient", coverage: 0 } } }],
      evidence: [],
      observations: [],
    });

    expect(report).toContain("No evidence items were returned");
    expect(report).toContain("No endpoint observation records");
    expect(report).toContain("absence is not evidence of complete coverage");
    expect(report).toContain("https://solscan.io/account/WalletAddress");
  });

  it("reads wallet intelligence from the persisted snapshot report and formats numeric evidence", () => {
    const report = buildEvidenceReportMarkdown({
      investigation: { id: "wallet-case" },
      subject: { entity_type: "wallet", address: "WalletAddress" },
      snapshots: [{
        payload: {
          assessment: { verdict: "INSUFFICIENT DATA", confidence: "low", coverage: 0.7 },
          report: {
            wallet: { address: "WalletAddress", observedTradeCount: 12, observedTransferCount: 4 },
            behavioralDna: {
              pricedTradeCoverage: 0.9,
              sample: { tradeCount: 12, transferCount: 4, requestedWindowDays: 30, paginationComplete: true },
            },
            walletIntelligence: {
              interpretation: "A review lead, not a verdict.",
              coverage: { registryCoverage: "partial", fullChainHistory: false },
              signals: [{ label: "Repeated rapid exits", summary: "Observed across three tokens.", threshold: "3 tokens / 10 trades", evidence: [{ tokenAddress: "Mint", buys: 2, sells: 3, firstBuyAt: "2026-12-12T10:00:00Z", firstSellAt: "2026-12-12T10:04:00Z", firstBuyToSellMinutes: 4 }] }],
              registryMatches: [],
              sanctionsMatches: [],
              sanctionsEvaluated: true,
              sanctionsSnapshotDate: "2026-09-13",
            },
          },
        },
      }],
    });

    expect(report).toContain("Observed trades / transfers: 12 / 4");
    expect(report).toContain("Priced-trade coverage: 90%");
    expect(report).toContain("Repeated rapid exits");
    expect(report).toContain("2 buys / 3 sells");
    expect(report).toContain("first observed buy 2026-12-12T10:00:00Z; first observed sell after first buy 2026-12-12T10:04:00Z");
    expect(report).toContain("not a lot-matched holding period");
    expect(report).toContain("Snapshot evaluated: 2026-09-13");
    expect(report).toContain("full-chain history: no");
    expect(report).not.toContain("### Token activity sample");
  });

  it("reads token supplements from the persisted snapshot report", () => {
    const report = buildEvidenceReportMarkdown({
      subject: { entity_type: "token", address: "Mint" },
      snapshots: [{
        payload: {
          assessment: { verdict: "INSUFFICIENT DATA", confidence: "medium", coverage: 0.78 },
          report: {
            token: { address: "Mint", name: "Example" },
            activity: { tradeCount: 15, requestedWindowDays: 30, windowVerified: true, buyCount: 9, sellCount: 6, buyVolumeCoverage: 0.9, sellVolumeCoverage: 0.8, paginationComplete: true, senderCoverage: 0.85 },
            marketHistory: { source: "token_ohlcv", points: 25, requestedDays: 30, startDate: "2026-11-15", endDate: "2026-12-10", complete: false, historyTruncated: true },
            walletCohortIntelligence: { interpretation: "Cohort patterns are review leads.", signals: [{ label: "Concentrated sell burst", summary: "Five sells across three senders.", threshold: "3 senders / 5 sells" }] },
          },
        },
      }],
    });

    expect(report).toContain("Trades: 15 across a requested 30-day window; verified window: yes");
    expect(report).toContain("candles: 25 / 30 requested days");
    expect(report).toContain("Concentrated sell burst");
    expect(report).toContain("Cohort patterns are review leads.");
  });

  it("escapes markdown table delimiters in endpoint metadata", () => {
    const report = buildEvidenceReportMarkdown({
      subject: { entity_type: "token", address: "Mint" },
      observations: [{ endpoint: "/a|b", completeness: "complete" }],
    });
    expect(report).toContain("/a\\|b");
  });
  it("includes wallet behaviour, registry, sanctions and historical pool supplements", () => {
    const report = buildEvidenceReportMarkdown({
      subject: { entity_type: "wallet", address: "WalletAddress" },
      supplemental: {
        wallet: { address: "WalletAddress", observedTradeCount: 12, observedTransferCount: 4 },
        walletBehavioralDna: {
          pricedTradeCoverage: 0.9,
          sample: { tradeCount: 12, transferCount: 4, requestedWindowDays: 30, paginationComplete: true },
        },
        walletIntelligence: {
          interpretation: "A review lead, not a verdict.",
          coverage: { registryCoverage: "partial", fullChainHistory: false },
          signals: [{ label: "Repeated rapid exits", summary: "Observed across three tokens.", threshold: "3 tokens / 10 trades", evidence: [{ tokenAddress: "Mint", buys: 2, sells: 3, firstBuyToSellMinutes: 4 }] }],
          registryMatches: [{ sourceName: "Registry A", pattern: "repeat deployer", observedAt: "2026-12-13", evidenceUrl: "https://example.com/evidence" }],
          sanctionsEvaluated: true,
          sanctionsSnapshotDate: "2026-09-13",
          sanctionsMatches: [{ entityName: "Entity A", sdnEntry: "123", sanctionsProgram: "Program A", snapshotDate: "2026-09-13", sourceUrl: "https://example.com/ofac" }],
        },
        historicalPoolMatches: [{ mint: "Mint", record: { inactivePoolCount: 2, observedPoolCount: 3, inactivityShare: 2 / 3, evidence: { poolAddress: "PoolAddress", lastPoolActivityAt: "2024-11-01" } } }],
      },
    });

    expect(report).toContain("Observed trades / transfers: 12 / 4");
    expect(report).toContain("Repeated rapid exits");
    expect(report).toContain("Registry A");
    expect(report).toContain("Entity A");
    expect(report).toContain("Historical pool exposure");
    expect(report).toContain("2 / 3 observed pools inactive");
    expect(report).toContain("https://solscan.io/account/PoolAddress");
    expect(report).toContain("DeFiLabX/SolRPDS");
    expect(report).toContain("CC BY 4.0");
    expect(report).toContain("source window ends 2024-11-01");
  });

  it("includes token activity, market-history and cohort supplements", () => {
    const report = buildEvidenceReportMarkdown({
      subject: { entity_type: "token", address: "Mint" },
      supplemental: {
        token: {
          activity: { tradeCount: 15, requestedWindowDays: 30, windowVerified: true, buyCount: 9, sellCount: 6, buyVolumeCoverage: 0.9, sellVolumeCoverage: 0.8, paginationComplete: true, senderCoverage: 0.85 },
          marketHistory: { source: "token_ohlcv", points: 25, requestedDays: 30, startDate: "2026-11-15", endDate: "2026-12-10", complete: false, historyTruncated: true },
          walletCohortIntelligence: { interpretation: "Cohort patterns are review leads.", signals: [{ label: "Concentrated sell burst", summary: "Five sells across three senders.", threshold: "3 senders / 5 sells" }] },
        },
      },
    });

    expect(report).toContain("Trades: 15 across a requested 30-day window; verified window: yes");
    expect(report).toContain("candles: 25 / 30 requested days");
    expect(report).toContain("Concentrated sell burst");
    expect(report).toContain("Cohort patterns are review leads.");
  });

  it("includes optional Pump.fun provider evidence without treating it as a verdict", () => {
    const report = buildEvidenceReportMarkdown({
      supplemental: {
        pumpFunHistory: {
          walletProfile: { status: "available", dataAsOf: "2026-12-13", walletClass: "active trader", pnlSol: 3.5, putInSol: 10, tookOutSol: 13.5, coins: 20, firstSeen: "2026-01-01", why: "Provider classification", summary: "Provider summary", recent: { tradesPerDay: 4, medianHoldSeconds: 60, fastShare: 0.2, snipeShare: 0.1, flipShare: 0.3 } },
          deployerHistory: { status: "available", dataAsOf: "2026-12-13", record: { launches: 12, graduations: 3, graduationRate: 0.25, bestPeakUsd: 120000, launchesLastDay: 1 }, last90Days: { launchesMeasured: 8, deadNextDay: 2, deadShare: 0.25 }, recentLaunches: [{ mint: "RecentMint", created: "2026-12-12", graduated: false, deadNextDay: null, peakMult24h: 1.4 }] },
          fundingWalk: { status: "available", walkedAt: "2026-12-13T10:00:00Z", answer: "Funding path observed", hops: [{ wallet: "WalletAddress", funder: "FunderAddress", amountSol: 2, method: "transfer", at: "2026-12-12T10:00:00Z", signature: "Signature" }], stopReason: "depth limit", stopWhy: "Configured limit reached" },
          launchChecks: [{ mint: "RecentMint", status: "available", flags: [{ flag: "creator-history", says: "Multiple launches" }] }],
        },
      },
    });
    expect(report).toContain("Pump.fun provider evidence");
    expect(report).toContain("Provider activity class: active trader");
    expect(report).toContain("Funding hop: WalletAddress funded by FunderAddress");
    expect(report).toContain("Recent launch [RecentMint]");
    expect(report).toContain("creator-history — Multiple launches");
    expect(report).toContain("do not establish wallet intent");
  });

  it("sanitizes provider text and rejects non-HTTPS evidence links", () => {
    const report = buildEvidenceReportMarkdown({
      supplemental: {
        walletIntelligence: {
          registryMatches: [{ sourceName: "<img src=x onerror=alert(1)>", pattern: "<script>alert(1)</script>", evidenceUrl: "javascript:alert(1)", observedAt: "2026-12-14" }],
          sanctionsMatches: [],
        },
        secondaryMarket: { pairUrl: "javascript:alert(2)" },
      },
    });

    expect(report).toContain("&lt;img src=x onerror=alert");
    expect(report).toContain("&gt;");
    expect(report).toContain("&lt;script&gt;alert");
    expect(report).toContain("&lt;/script&gt;");
    expect(report).not.toContain("javascript:");
    expect(report).not.toContain("Secondary DEX Screener market snapshot");
    expect(report).toContain("Historical pool lookup was not included in this report payload.");
    expect(report).toContain("Sanctions lookup was present but not evaluated.");
    expect(report).not.toContain("No observed token matched a historical inactive-pool record");
    expect(report).not.toContain("[source evidence](");
    expect(report).not.toContain("[Open source pair](");
  });

  it("escapes Markdown control syntax in untrusted evidence and safely delimits HTTPS links", () => {
    const report = buildEvidenceReportMarkdown({
      evidence: [{
        id: "untrusted",
        title: "[click me](https://attacker.example)",
        detail: "**injected heading**\\n# forged section",
      }],
      supplemental: {
        walletIntelligence: {
          registryMatches: [{
            sourceName: "Verified source",
            pattern: "Review",
            observedAt: "2026-12-14",
            evidenceUrl: "https://provider.example/evidence/(record-1)",
          }, {
            sourceName: "Credential URL",
            pattern: "Review",
            observedAt: "2026-12-14",
            evidenceUrl: "https://user:password@provider.example/evidence",
          }],
        },
      },
    });

    expect(report).toContain("\\[click me\\]\\(https://attacker.example\\)");
    expect(report).toContain("\\*\\*injected heading\\*\\*");
    expect(report).toContain("[source evidence](<https://provider.example/evidence/(record-1)>)");
    expect(report).not.toContain("https://user:password@provider.example");
  });

  it("includes secondary DEX Screener context without promoting it to risk evidence", () => {
    const report = buildEvidenceReportMarkdown({
      supplemental: {
        secondaryMarket: { retrievedAt: "2026-12-14T10:00:00Z", dexId: "raydium", pairAddress: "PairAddress", priceUsd: 0.2, liquidityUsd: 50000, volume24hUsd: 10000, buys24h: 60, sells24h: 40, priceChange24hPct: 5, pairUrl: "https://dexscreener.com/solana/pair", limitations: ["Only one pair was returned."] },
      },
    });
    expect(report).toContain("Secondary DEX Screener market snapshot");
    expect(report).toContain("https://dexscreener.com/solana/pair");
    expect(report).toContain("feed the risk score");
  });

  it("escapes untrusted report text and rejects non-HTTPS source links", () => {
    const report = buildEvidenceReportMarkdown({
      evidence: [{ id: "unsafe", title: "<script>alert(1)</script>", detail: "<img src=x onerror=alert(1)>" }],
      supplemental: {
        walletIntelligence: {
          registryMatches: [{ sourceName: "Untrusted source", pattern: "pattern", observedAt: "2026-12-14", evidenceUrl: "javascript:alert(1)" }],
        },
      },
    });
    expect(report).toContain("&lt;script&gt;alert\\(1\\)&lt;/script&gt;");
    expect(report).toContain("&lt;img src=x onerror=alert\\(1\\)&gt;");
    expect(report).not.toContain("](javascript:");
  });

  it("labels absent sanctions and historical-pool lookups as not included", () => {
    const report = buildEvidenceReportMarkdown({
      supplemental: { walletIntelligence: { registryMatches: [] } },
    });
    expect(report).toContain("Sanctions lookup was not included in this report payload.");
    expect(report).toContain("Historical pool lookup was not included in this report payload.");
  });

  it("escapes untrusted timestamps and case metadata before Markdown rendering", () => {
    const report = buildEvidenceReportMarkdown({
      investigation: {
        created_at: "2026-12-14 | [created](https://attacker.example)",
        updated_at: "2026-12-14 | [updated](https://attacker.example)",
      },
      subject: { entity_type: "wallet", address: "WalletAddress" },
      evidence: [{ id: "e-1", title: "Observed trade", observation_id: "obs-1" }],
      observations: [{
        id: "obs-1",
        event_at: "2026-12-13 | [event](https://attacker.example)",
        retrieved_at: "2026-12-14 | [retrieved](https://attacker.example)",
      }],
      supplemental: {
        walletIntelligence: {
          signals: [{
            label: "Review lead",
            evidence: [{
              firstBuyAt: "2026-12-12 | [buy](https://attacker.example)",
              firstSellAt: "2026-12-12 | [sell](https://attacker.example)",
            }],
          }],
          registryMatches: [{
            sourceName: "Source",
            pattern: "Pattern",
            observedAt: "2026-12-12 | [registry](https://attacker.example)",
          }],
        },
      },
    });

    expect(report).toContain("\\| \\[created\\]\\(https://attacker.example\\)");
    expect(report).toContain("\\| \\[updated\\]\\(https://attacker.example\\)");
    expect(report).toContain("\\| \\[event\\]\\(https://attacker.example\\)");
    expect(report).toContain("\\| \\[retrieved\\]\\(https://attacker.example\\)");
    expect(report).toContain("\\| \\[buy\\]\\(https://attacker.example\\)");
    expect(report).toContain("\\| \\[sell\\]\\(https://attacker.example\\)");
    expect(report).toContain("\\| \\[registry\\]\\(https://attacker.example\\)");
    expect(report).not.toContain("[created](");
    expect(report).not.toContain("[event](");
  });


});
