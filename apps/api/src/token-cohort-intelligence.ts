export type TokenTradeObservation = {
  sender: string | null;
  kind: string | null;
  timestamp: number | null;
  volumeUsd: number | null;
};

export type TokenCohortSignal = {
  id: "rapid-buy-sell-cohort" | "synchronized-sell-burst";
  label: string;
  severity: "review";
  summary: string;
  threshold: string;
  evidence: Array<{
    sender: string;
    buys: number;
    sells: number;
    firstBuyAt: string | null;
    firstSellAt: string | null;
    firstBuyToSellMinutes: number | null;
    sellVolumeUsd: number | null;
  }>;
};

function iso(value: number | null): string | null {
  return value === null ? null : new Date(value).toISOString();
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Derive review-only behaviour signals from the observed transaction-sender
 * cohort for one token. Sender addresses are not beneficial-owner identities.
 */
export function deriveTokenCohortIntelligence(
  trades: TokenTradeObservation[],
  coverage: { requestedWindowDays: number; paginationComplete: boolean; senderCoverage: number },
) {
  const bySender = new Map<string, TokenTradeObservation[]>();
  for (const trade of trades) {
    if (!trade.sender || (trade.kind !== "buy" && trade.kind !== "sell")) continue;
    const rows = bySender.get(trade.sender) ?? [];
    rows.push(trade);
    bySender.set(trade.sender, rows);
  }

  const senderEvidence = [...bySender.entries()].map(([sender, rows]) => {
    const buys = rows.filter((row) => row.kind === "buy");
    const sells = rows.filter((row) => row.kind === "sell");
    const buyTimes = buys.map((row) => row.timestamp).filter((value): value is number => value !== null).sort((a, b) => a - b);
    const sellTimes = sells.map((row) => row.timestamp).filter((value): value is number => value !== null).sort((a, b) => a - b);
    const firstBuy = buyTimes[0] ?? null;
    const firstSell = sellTimes.find((value) => firstBuy !== null && value >= firstBuy) ?? null;
    const pricedSells = sells.map((row) => row.volumeUsd).filter((value): value is number => value !== null);
    return {
      sender,
      buys: buys.length,
      sells: sells.length,
      firstBuyAt: iso(firstBuy),
      firstSellAt: iso(firstSell),
      firstBuyToSellMinutes: firstBuy !== null && firstSell !== null ? round((firstSell - firstBuy) / 60_000) : null,
      sellVolumeUsd: pricedSells.length ? round(pricedSells.reduce((sum, value) => sum + value, 0)) : null,
      firstBuyTimestamp: firstBuy,
      firstSellTimestamp: firstSell,
    };
  });

  const signals: TokenCohortSignal[] = [];
  const rapid = senderEvidence.filter((item) =>
    item.buys > 0 && item.sells > 0 && item.firstBuyToSellMinutes !== null && item.firstBuyToSellMinutes <= 60,
  );
  if (trades.length >= 10 && rapid.length >= 3) {
    signals.push({
      id: "rapid-buy-sell-cohort",
      label: "Multiple traders rapidly bought and sold this token",
      severity: "review",
      summary: `${rapid.length} observed transaction senders each had a first observed buy followed by a sell within 60 minutes. This can reflect ordinary fast trading, arbitrage or bots; it is not proof of coordination or manipulation.`,
      threshold: "At least 3 distinct transaction senders with a first observed buy-to-sell interval <= 60 minutes, in a sample of at least 10 trades.",
      evidence: rapid.slice(0, 10).map(({ sender, buys, sells, firstBuyAt, firstSellAt, firstBuyToSellMinutes, sellVolumeUsd }) => ({
        sender, buys, sells, firstBuyAt, firstSellAt, firstBuyToSellMinutes, sellVolumeUsd,
      })),
    });
  }

  const sells = trades
    .filter((trade) => trade.sender && trade.kind === "sell" && trade.timestamp !== null)
    .sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));
  let bestWindow: { start: number; end: number; senders: Set<string>; rows: TokenTradeObservation[] } | null = null;
  let left = 0;
  for (let right = 0; right < sells.length; right += 1) {
    const currentTime = sells[right].timestamp ?? 0;
    while (left <= right && currentTime - (sells[left].timestamp ?? 0) > 10 * 60_000) left += 1;
    const rows = sells.slice(left, right + 1);
    const senders = new Set(rows.map((row) => row.sender).filter((value): value is string => Boolean(value)));
    if (!bestWindow || senders.size > bestWindow.senders.size ||
      (senders.size === bestWindow.senders.size && rows.length > bestWindow.rows.length)) {
      bestWindow = { start: sells[left].timestamp ?? currentTime, end: currentTime, senders, rows };
    }
  }
  if (trades.length >= 10 && bestWindow && bestWindow.senders.size >= 3 && bestWindow.rows.length >= 5) {
    const evidence = [...bestWindow.senders].map((sender) => {
      const senderRows = bestWindow!.rows.filter((row) => row.sender === sender);
      const senderBuys = senderEvidence.find((item) => item.sender === sender);
      const priced = senderRows.map((row) => row.volumeUsd).filter((value): value is number => value !== null);
      return {
        sender,
        buys: senderBuys?.buys ?? 0,
        sells: senderRows.length,
        firstBuyAt: senderBuys?.firstBuyAt ?? null,
        firstSellAt: iso(Math.min(...senderRows.map((row) => row.timestamp ?? bestWindow!.start))),
        firstBuyToSellMinutes: senderBuys?.firstBuyToSellMinutes ?? null,
        sellVolumeUsd: priced.length ? round(priced.reduce((sum, value) => sum + value, 0)) : null,
      };
    });
    signals.push({
      id: "synchronized-sell-burst",
      label: "Concentrated multi-sender sell burst",
      severity: "review",
      summary: `${bestWindow.senders.size} transaction senders made ${bestWindow.rows.length} sells within a 10-minute interval. A shared market reaction or liquidity event can produce the same pattern; timing alone does not prove coordination.`,
      threshold: "At least 3 distinct transaction senders and at least 5 sells within any 10-minute interval, in a sample of at least 10 trades.",
      evidence,
    });
  }

  const senderCoverageAdequate = coverage.senderCoverage >= 0.8;
  const timestampCoverage = trades.length
    ? trades.filter((trade) => trade.timestamp !== null).length / trades.length
    : 0;
  const timestampCoverageAdequate = timestampCoverage >= 0.8;
  const sampleComplete = trades.length >= 10 && coverage.paginationComplete &&
    senderCoverageAdequate && timestampCoverageAdequate;
  return {
    status: signals.length ? "patterns_require_review" : sampleComplete ? "no_pattern_detected_in_sample" : "insufficient_history",
    signals,
    coverage: {
      requestedWindowDays: coverage.requestedWindowDays,
      paginationComplete: coverage.paginationComplete,
      senderCoverage: coverage.senderCoverage,
      senderCoverageAdequate,
      timestampCoverage: round(timestampCoverage),
      timestampCoverageAdequate,
      observedTrades: trades.length,
      observedSenders: bySender.size,
      fullChainHistory: false,
    },
    interpretation: "These are review leads from the returned token-trade sample. A no-pattern result requires at least 10 trades, complete pagination, >=80% sender coverage and >=80% timestamp coverage. Transaction senders are not assumed to be beneficial owners. A sell burst or rapid trading can occur during normal market activity and does not establish common ownership, coordination, manipulation, intent or wrongdoing. No detected pattern is not evidence that the token or its traders are safe.",
  };
}
