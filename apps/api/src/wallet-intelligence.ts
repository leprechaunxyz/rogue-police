import registry from "./data/wallet-risk-registry.json";
import sanctions from "./data/ofac-solana-sanctions.json";

export type WalletTradeSample = {
  kind: string | null;
  tokenAddress: string | null;
  timestamp: number | null;
  volumeUsd: number | null;
};

export type WalletRegistryRecord = {
  address: string;
  sourceId: string;
  sourceStatus: "confirmed" | "likely" | "reported" | "retracted";
  pattern: string;
  evidenceUrl: string;
  observedAt: string;
  tokenAddress?: string | null;
};

export type WalletPatternSignal = {
  id: string;
  label: string;
  severity: "informational" | "review";
  summary: string;
  evidence: Array<{ tokenAddress: string; buys: number; sells: number; firstBuyAt: string | null; firstSellAt: string | null; firstBuyToSellMinutes: number | null; buyVolumeUsd: number | null; sellVolumeUsd: number | null; pricedTradeCoverage: number }>;
  threshold: string;
};

const registryRecords = (registry as {
  records: WalletRegistryRecord[];
  sources: Array<{ id: string; name: string; url: string; status: string; displayPolicy: string }>;
});

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function iso(timestamp: number | null): string | null {
  return timestamp === null ? null : new Date(timestamp).toISOString();
}

/**
 * Detects repeatable trading behaviours in the returned sample. These are
 * review leads, never proof of a rug, common ownership, intent or identity.
 */
export function deriveWalletIntelligence(
  address: string,
  trades: WalletTradeSample[],
  coverage: { requestedWindowDays: number; paginationComplete: boolean; pricedTradeCoverage: number },
  records: WalletRegistryRecord[] = registryRecords.records,
) {
  const grouped = new Map<string, WalletTradeSample[]>();
  for (const trade of trades) {
    if (!trade.tokenAddress || (trade.kind !== "buy" && trade.kind !== "sell")) continue;
    const rows = grouped.get(trade.tokenAddress) ?? [];
    rows.push(trade);
    grouped.set(trade.tokenAddress, rows);
  }

  const tokenEvidence = [...grouped.entries()].map(([tokenAddress, rows]) => {
    const buys = rows.filter((row) => row.kind === "buy");
    const sells = rows.filter((row) => row.kind === "sell");
    const buyTimes = buys.map((row) => row.timestamp).filter((value): value is number => value !== null).sort((a,b)=>a-b);
    const sellTimes = sells.map((row) => row.timestamp).filter((value): value is number => value !== null).sort((a,b)=>a-b);
    const firstBuyAt = buyTimes[0] ?? null;
    const firstSellAfterBuy = sellTimes.find((value) => firstBuyAt !== null && value >= firstBuyAt) ?? null; // First observed interval, not lot-level holding time.
    const pricedTradeCoverage = rows.length ? round(rows.filter((row) => row.volumeUsd !== null).length / rows.length) : 0;
    const buyValues = buys.map((row) => row.volumeUsd).filter((value): value is number => value !== null);
    const sellValues = sells.map((row) => row.volumeUsd).filter((value): value is number => value !== null);
    const buyVolumeUsd = buyValues.length ? round(buyValues.reduce((sum,value)=>sum+value,0)) : null;
    const sellVolumeUsd = sellValues.length ? round(sellValues.reduce((sum,value)=>sum+value,0)) : null;
    const firstBuyToSellMinutes = firstBuyAt !== null && firstSellAfterBuy !== null
      ? round((firstSellAfterBuy-firstBuyAt)/60_000)
      : null;
    return { tokenAddress, buys:buys.length, sells:sells.length, firstBuyAt:iso(firstBuyAt), firstSellAt:iso(firstSellAfterBuy), firstBuyToSellMinutes, buyVolumeUsd, sellVolumeUsd, pricedTradeCoverage };
  });

  const rapidRoundTrips = tokenEvidence.filter((item) =>
    item.buys > 0 && item.sells > 0 && item.firstBuyToSellMinutes !== null && item.firstBuyToSellMinutes <= 60,
  );
  const repeatSellThrough = tokenEvidence.filter((item) =>
    item.buys > 0 && item.sells > 0 && item.buyVolumeUsd !== null && item.sellVolumeUsd !== null &&
    item.buyVolumeUsd > 0 && item.sellVolumeUsd >= item.buyVolumeUsd * 2 && item.pricedTradeCoverage >= 0.8,
  );
  const signals: WalletPatternSignal[] = [];

  if (rapidRoundTrips.length >= 3 && trades.length >= 10) {
    signals.push({
      id:"repeated-rapid-round-trips",
      label:"Repeated rapid token exits",
      severity:"review",
      summary:`The observed sample contains buy-then-sell activity within 60 minutes on ${rapidRoundTrips.length} distinct tokens. This can reflect fast trading or arbitrage; it is not proof of manipulation or a rug.`,
      evidence:rapidRoundTrips.slice(0,10),
      threshold:"At least 3 distinct tokens with a first observed buy followed by a sell within 60 minutes, across at least 10 returned trades."
    });
  }

  if (repeatSellThrough.length >= 3 && coverage.pricedTradeCoverage >= 0.8) {
    signals.push({
      id:"multi-token-sell-through",
      label:"Repeated multi-token sell-through",
      severity:"review",
      summary:`On ${repeatSellThrough.length} distinct tokens, priced sell volume is at least 2× priced buy volume in the returned sample. Transfers, off-venue activity and missing prices can materially change this picture.`,
      evidence:repeatSellThrough.slice(0,10),
      threshold:"At least 3 distinct tokens with priced buy and sell volume, each showing sell volume >= 2× buy volume and >=80% priced-trade coverage for that token; overall sample priced-trade coverage >= 80%."
    });
  }

  const sanctionsMatches = sanctions.addresses
    .filter((record) => record.address === address)
    .map((record) => ({
      ...record,
      sourceName: sanctions.source.name,
      sourceUrl: sanctions.source.upstream,
      snapshotDate: sanctions.source.snapshotDate,
      reverifyBeforeReliance: true,
    }));

  const matches = records.filter((record) => record.address === address && record.sourceStatus !== "retracted");
  const sourceById = new Map(registryRecords.sources.map((source)=>[source.id,source]));
  const registryMatches = matches.map((match)=>({
    ...match,
    sourceName:sourceById.get(match.sourceId)?.name ?? match.sourceId,
    sourceUrl:sourceById.get(match.sourceId)?.url ?? null,
  }));

  const pricedCoverageAdequate = coverage.pricedTradeCoverage >= 0.8;
  const tokenAddressCoverage = trades.length
    ? trades.filter((trade) => Boolean(trade.tokenAddress)).length / trades.length
    : 0;
  const timestampCoverage = trades.length
    ? trades.filter((trade) => trade.timestamp !== null).length / trades.length
    : 0;
  const tokenAddressCoverageAdequate = tokenAddressCoverage >= 0.8;
  const timestampCoverageAdequate = timestampCoverage >= 0.8;
  const sampleComplete = trades.length >= 10 && coverage.paginationComplete &&
    pricedCoverageAdequate && tokenAddressCoverageAdequate && timestampCoverageAdequate;
  const status = registryMatches.length
    ? "source_record_found"
    : signals.length
      ? "patterns_require_review"
      : sampleComplete
        ? "no_pattern_detected_in_sample"
        : "insufficient_history";

  // A three-way label is emitted only when the observed sample supports it.
  // "Clean" is strictly scoped to this complete 30-day provider sample; it is
  // never a claim about lifetime history or guaranteed safety.
  const confirmedRegistryMatches = registryMatches.filter((match) => match.sourceStatus === "confirmed");
  const hasUnverifiedRegistryLead = registryMatches.some((match) =>
    match.sourceStatus === "likely" || match.sourceStatus === "reported",
  );
  const classification: "dubious" | "neutral" | "clean" | "insufficient_history" =
    sanctionsMatches.length > 0 || confirmedRegistryMatches.length > 0
      ? "dubious"
      : !sampleComplete || coverage.requestedWindowDays < 30
        ? "insufficient_history"
        : signals.length > 0 || hasUnverifiedRegistryLead
          ? "neutral"
          : "clean";
  const classificationReason = classification === "dubious"
    ? sanctionsMatches.length > 0
      ? "A dated sanctions-list address match was found. This is a separate compliance signal, not proof of a rug pull; verify the current official record before relying on it."
      : "A source record marked confirmed matches this address. Review its original evidence and meaning; this is not, by itself, proof of wallet ownership, intent or a rug pull."
    : classification === "insufficient_history"
      ? "The available activity sample does not meet the minimum history, pagination, timestamp and pricing coverage required for a three-way assessment."
      : classification === "neutral"
        ? signals.length > 0
          ? "The sample contains behavioural patterns that warrant review, but those patterns can have legitimate explanations and do not establish wrongdoing."
          : "A third-party record is marked likely or reported, not confirmed. It is shown as a lead and is not treated as an established adverse finding."
        : "No configured adverse signal was found in the complete, sufficiently covered 30-day sample. This does not mean the wallet is safe or that its lifetime history is clean.";

  return {
    address,
    status,
    classification,
    classificationReason,
    label: status === "source_record_found"
      ? "Source record found"
      : status === "patterns_require_review"
        ? "Behavioural patterns require review"
        : status === "no_pattern_detected_in_sample"
          ? "No configured pattern detected in this sample"
          : "Insufficient historical coverage",
    signals,
    observedTokenAddresses: tokenEvidence.map((item) => item.tokenAddress),
    registryMatches,
    registryRecordCount:registryMatches.length,
    sanctionsMatches,
    sanctionsEvaluated:true,
    sanctionsSnapshotDate:sanctions.source.snapshotDate,
    sanctionsSourceUrl:sanctions.source.upstream,
    localRegistryUpdatedAt:registry.updatedAt,
    sources:registryRecords.sources.map((source)=>({id:source.id,name:source.name,url:source.url,status:source.status})),
    coverage:{
      activityWindowDays:coverage.requestedWindowDays,
      activityPaginationComplete:coverage.paginationComplete,
      pricedTradeCoverage:coverage.pricedTradeCoverage,
      pricedCoverageAdequate,
      tokenAddressCoverage:round(tokenAddressCoverage),
      tokenAddressCoverageAdequate,
      timestampCoverage:round(timestampCoverage),
      timestampCoverageAdequate,
      observedTrades:trades.length,
      observedTokens:tokenEvidence.length,
      fullChainHistory:false,
      registryCoverage:"partial",
    },
    interpretation:"This is an evidence-triage classification, not an automatic blacklist or safety guarantee. Pattern signals are review leads generated from the explicitly observed CoinGecko sample; registry records preserve their source labels. A clean classification is limited to a complete 30-day sample with at least 10 trades and >=80% priced-trade, token-address and timestamp coverage. The absence of a detected pattern is not evidence that a wallet is clean, and it does not mean lifetime history is clean. Shared funders, counterparties and timing do not establish common ownership or coordination.",
  };
}
