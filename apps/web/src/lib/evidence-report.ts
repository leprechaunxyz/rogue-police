type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function rawText(value: unknown, fallback = "Not recorded"): string {
  let raw: string;
  if (typeof value === "string" && value.trim()) raw = value.trim();
  else if (typeof value === "number" && Number.isFinite(value)) raw = String(value);
  else if (typeof value === "boolean") raw = String(value);
  else return fallback;
  let clean = "";
  for (const character of raw) {
    const code = character.charCodeAt(0);
    if (code === 10 || code === 13) clean += " ";
    else if (code < 32 || code === 127) continue;
    else clean += character;
  }
  return clean;
}

function text(value: unknown, fallback = "Not recorded"): string {
  const raw = rawText(value, fallback);
  const markdownSpecial = new Set(["\\", String.fromCharCode(96), "*", "_", "{", "}", "[", "]", "(", ")", "#", "+", "!", "~"]);
  let safe = "";
  for (const character of raw) {
    if (character === "<") safe += "&lt;";
    else if (character === ">") safe += "&gt;";
    else {
      if (markdownSpecial.has(character)) safe += "\\";
      safe += character;
    }
  }
  return safe;
}

function safeHttpUrl(value: unknown): string {
  const candidate = rawText(value, "");
  if (!candidate) return "";
  for (const character of candidate) {
    const code = character.charCodeAt(0);
    if (code <= 32 || code === 127 || character === "<" || character === ">") return "";
  }
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password
      ? url.href
      : "";
  } catch {
    return "";
  }
}

function formatPercent(value: unknown): string {
  return typeof value === "number" && Number.isFinite(value)
    ? `${Math.round(value * 100)}%`
    : "Not recorded";
}

function escapeTable(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/[\r\n]+/g, " ");
}

/**
 * Build a human-readable report from the same immutable v2 case payload used
 * by the JSON export. It deliberately reports source observations separately
 * from derived findings and never upgrades missing data into a negative result.
 */
export function buildEvidenceReportMarkdown(input: unknown, exportedAt = new Date().toISOString()): string {
  const root = asRecord(input);
  const investigation = asRecord(root.investigation);
  const subject = asRecord(root.subject);
  const snapshots = asArray(root.snapshots);
  const latestSnapshot = asRecord(snapshots[snapshots.length - 1]);
  const snapshotPayload = asRecord(latestSnapshot.payload);
  const assessment = asRecord(snapshotPayload.assessment ?? snapshotPayload);
  const report = asRecord(snapshotPayload.report);
  const observations = asArray(root.observations).map(asRecord);
  const evidence = asArray(root.evidence).map(asRecord);
  const evidenceLinks = asArray(root.evidenceLinks).map(asRecord);
  const entityType = text(subject.entity_type, "subject");
  const address = rawText(subject.address, "");
  const addressLabel = text(address, "");
  const metadata = asRecord(subject.metadata);
  const name = text(metadata.name, entityType === "wallet" ? "Solana wallet" : "Solana token");
  const symbol = text(metadata.symbol, "");
  const caseId = text(investigation.id, "Unknown case");
  const verdict = text(assessment.verdict, "INSUFFICIENT DATA");
  const confidence = text(assessment.confidence, "Not recorded");
  const coverage = formatPercent(assessment.coverage);
  const createdAt = text(investigation.created_at);
  const updatedAt = text(investigation.updated_at);
  const caseStatus = text(investigation.status, "Not recorded");
  const limitations = [
    ...asArray(assessment.limitations),
    ...asArray(report.limitations),
  ].map((item) => text(item, "")).filter(Boolean);
  const evidenceRows = evidence.map((item) => {
    const id = rawText(item.id, "");
    const link = evidenceLinks.find((candidate) => candidate.evidence_id === id);
    const relatedAddress = rawText(link?.related_entity_address, "");
    const relatedAddressLabel = text(relatedAddress, "");
    const relatedType = text(link?.related_entity_type, "entity");
    const relatedReference = relatedAddress
      ? `[${relatedAddressLabel}](<https://solscan.io/${relatedType === "token" ? "token" : "account"}/${encodeURIComponent(relatedAddress)}>)`
      : "None linked";
    const observationId = rawText(item.observation_id, "");
    const observation = observations.find((candidate) => candidate.id === observationId);
    const sourceProvider = text(observation?.provider, "Provider not recorded");
    const sourceEndpoint = text(observation?.endpoint, "Not directly linked");
    const sourceCompleteness = text(observation?.completeness, "unknown");
    const sourceEventAt = text(observation?.event_at, "");
    const sourceRetrievedAt = text(observation?.retrieved_at, "");
    const sourceTimestamp = sourceEventAt || sourceRetrievedAt || "Not recorded";
    const sourceTimestampType = sourceEventAt ? "event time" : sourceRetrievedAt ? "retrieval time" : "timestamp unavailable";
    return [
      `### ${text(item.title, "Evidence item")}`,
      `- Domain: ${text(item.domain)}`,
      `- Classification: ${text(item.evidence_class, "unclassified")}`,
      `- Polarity: ${text(item.polarity, "neutral")}`,
      `- Severity: ${typeof item.severity === "number" ? item.severity : "Not recorded"}`,
      `- Confidence: ${formatPercent(item.confidence)}`,
      `- Source observation: ${sourceProvider} ${sourceEndpoint} (${sourceCompleteness})`,
      `- Source timestamp: ${sourceTimestamp} (${sourceTimestampType})`,
      `- Related ${relatedType}: ${relatedReference}`,
      "",
      text(item.detail, "No supporting detail was recorded."),
    ].join("\n");
  });
  const observationRows = observations.map((item) => {
    const pagination = asRecord(item.pagination);
    const paginationSummary = Object.keys(pagination).length
      ? Object.entries(pagination).slice(0, 8).map(([key, value]) => `${text(key)}=${text(value)}`).join("; ")
      : "No pagination metadata";
    return `| ${escapeTable(text(item.provider, "Provider not recorded"))} | ${escapeTable(text(item.endpoint))} | ${escapeTable(text(item.completeness, "unknown"))} | ${escapeTable(text(item.event_at, ""))} | ${escapeTable(text(item.retrieved_at, ""))} | ${escapeTable(paginationSummary)} |`;
  });
  const subjectLink = address
    ? entityType === "wallet"
      ? `https://solscan.io/account/${encodeURIComponent(address)}`
      : `https://solscan.io/token/${encodeURIComponent(address)}`
    : "";
  // Persisted case snapshots store wallet/token supplements under report.
  // An explicit caller-provided supplemental object takes precedence when available.
  const supplementalOverride = asRecord(root.supplemental);
  const wallet = { ...asRecord(report.wallet), ...asRecord(supplementalOverride.wallet) };
  const walletIntelligence = { ...asRecord(report.walletIntelligence), ...asRecord(supplementalOverride.walletIntelligence) };
  const walletBehavioralDna = { ...asRecord(report.behavioralDna), ...asRecord(supplementalOverride.walletBehavioralDna ?? supplementalOverride.behavioralDna) };
  const walletCoverage = asRecord(walletIntelligence.coverage);
  const walletSample = asRecord(walletBehavioralDna.sample);
  const walletSignals = asArray(walletIntelligence.signals).map(asRecord);
  const hasRegistryMatches = Array.isArray(walletIntelligence.registryMatches);
  const hasSanctionsMatches = Array.isArray(walletIntelligence.sanctionsMatches) && walletIntelligence.sanctionsEvaluated === true;
  const hasSanctionsLookupPayload = Array.isArray(walletIntelligence.sanctionsMatches);
  const hasHistoricalPoolMatches = Array.isArray(supplementalOverride.historicalPoolMatches);
  const registryMatches = asArray(walletIntelligence.registryMatches).map(asRecord);
  const sanctionsMatches = asArray(walletIntelligence.sanctionsMatches).map(asRecord);
  const poolMatches = asArray(supplementalOverride.historicalPoolMatches).map(asRecord);
  const pumpFunHistory = asRecord(supplementalOverride.pumpFunHistory);
  const pumpFunProfile = asRecord(pumpFunHistory.walletProfile);
  const pumpFunDeployer = asRecord(pumpFunHistory.deployerHistory);
  const pumpFunDeployerRecord = asRecord(pumpFunDeployer.record);
  const pumpFunFundingWalk = asRecord(pumpFunHistory.fundingWalk);
  const secondaryMarket = asRecord(supplementalOverride.secondaryMarket);
  const hasSecondaryMarketSnapshot = ["retrievedAt", "dexId", "pairAddress", "priceUsd", "liquidityUsd", "volume24hUsd", "buys24h", "sells24h", "priceChange24hPct"]
    .some((key) => secondaryMarket[key] !== undefined && secondaryMarket[key] !== null);
  const tokenOverride = asRecord(supplementalOverride.token);
  const tokenSupplement = {
    activity: tokenOverride.activity ?? supplementalOverride.activity ?? report.activity,
    marketHistory: tokenOverride.marketHistory ?? supplementalOverride.marketHistory ?? report.marketHistory,
    walletCohortIntelligence: tokenOverride.walletCohortIntelligence ?? supplementalOverride.walletCohortIntelligence ?? report.walletCohortIntelligence,
  };
  const tokenActivity = asRecord(tokenSupplement.activity);
  const tokenMarketHistory = asRecord(tokenSupplement.marketHistory);
  const cohort = asRecord(tokenSupplement.walletCohortIntelligence);
  const cohortSignals = asArray(cohort.signals).map(asRecord);
  const supplementalRows: string[] = [];
  if (Object.keys(wallet).length || Object.keys(walletIntelligence).length) {
    supplementalRows.push("### Wallet sample");
    supplementalRows.push("- Address: " + text(wallet.address));
    supplementalRows.push("- Observed trades / transfers: " + text(walletSample.tradeCount, "Not recorded") + " / " + text(walletSample.transferCount, "Not recorded"));
    supplementalRows.push("- Requested activity window: " + text(walletSample.requestedWindowDays, "Not recorded") + " days");
    supplementalRows.push("- Pagination complete: " + (walletSample.paginationComplete === true ? "yes, within returned provider responses" : "no or not verified"));
    supplementalRows.push("- Priced-trade coverage: " + formatPercent(walletBehavioralDna.pricedTradeCoverage));
    supplementalRows.push("- Historical intelligence coverage: " + text(walletCoverage.registryCoverage, "Not recorded") + "; full-chain history: " + (walletCoverage.fullChainHistory === true ? "yes" : "no"));
    supplementalRows.push(text(walletIntelligence.interpretation, "No wallet-intelligence interpretation was recorded."));
    supplementalRows.push("");
    supplementalRows.push("### Behavioural review leads");
    if (walletSignals.length) {
      for (const signal of walletSignals) {
        supplementalRows.push("- " + text(signal.label, "Review signal") + ": " + text(signal.summary, "No summary recorded"));
        supplementalRows.push("  - Rule threshold: " + text(signal.threshold));
        for (const entryValue of asArray(signal.evidence)) {
          const entry = asRecord(entryValue);
          supplementalRows.push("  - " + text(entry.tokenAddress, "Token not recorded") + ": " + text(entry.buys, "—") + " buys / " + text(entry.sells, "—") + " sells; first observed buy "  + text(entry.firstBuyAt, "") + "; first observed sell after first buy "  + text(entry.firstSellAt, "") + "; first observed buy-to-sell interval " + text(entry.firstBuyToSellMinutes, "unknown") + " minutes. This interval is not a lot-matched holding period.");
        }
      }
    } else {
      supplementalRows.push("- No configured wallet pattern crossed its review threshold in this sample; this is not a clean-wallet determination.");
    }
    supplementalRows.push("");
    supplementalRows.push("### External registry matches");
    if (registryMatches.length) {
      for (const match of registryMatches) {
        const url = safeHttpUrl(match.evidenceUrl);
        supplementalRows.push("- " + text(match.sourceName) + ": " + text(match.pattern) + " · observed "  + text(match.observedAt, "") + (url ? " · [source evidence](<" + url + ">)" : ""));
      }
    } else supplementalRows.push(hasRegistryMatches ? "- No registry match was recorded." : "- Registry lookup was not included in this report payload.");
    supplementalRows.push("");
    supplementalRows.push("### Sanctions evidence");
    if (sanctionsMatches.length) {
      for (const match of sanctionsMatches) {
        const url = safeHttpUrl(match.sourceUrl);
        supplementalRows.push("- " + text(match.entityName) + " · SDN " + text(match.sdnEntry) + " · " + text(match.sanctionsProgram) + " · snapshot "  + text(match.snapshotDate, "") + (url ? " · [official source](<" + url + ">)" : ""));
      }
    } else supplementalRows.push(hasSanctionsMatches ? "- No sanctions address match was recorded. Snapshot evaluated: " + text(walletIntelligence.sanctionsSnapshotDate, "") : hasSanctionsLookupPayload ? "- Sanctions lookup was present but not evaluated." : "- Sanctions lookup was not included in this report payload.");
    supplementalRows.push("");
    supplementalRows.push("### Historical pool exposure");
    if (poolMatches.length) {
      for (const match of poolMatches) {
        const record = asRecord(match.record);
        const poolEvidence = asRecord(record.evidence);
        const mint = rawText(match.mint, "");
        const mintLabel = text(mint, "");
        const poolAddress = rawText(poolEvidence.poolAddress, "");
        const mintLink = mint ? "[" + mintLabel + "](<https://solscan.io/token/" + encodeURIComponent(mint) + ">)" : "Mint not recorded";
        const poolLink = poolAddress ? " · [pool evidence](<https://solscan.io/account/" + encodeURIComponent(poolAddress) + ">)" : "";
        supplementalRows.push("- " + mintLink + ": " + text(record.inactivePoolCount, "—") + " / " + text(record.observedPoolCount, "—") + " observed pools inactive; inactivity share " + formatPercent(record.inactivityShare) + "; last pool activity " + text(poolEvidence.lastPoolActivityAt) + poolLink);
      }
    } else supplementalRows.push(hasHistoricalPoolMatches ? "- No observed token matched a historical inactive-pool record in the loaded sample." : "- Historical pool lookup was not included in this report payload.");
    if (hasHistoricalPoolMatches) supplementalRows.push("Source: [DeFiLabX/SolRPDS](https://github.com/DeFiLabX/SolRPDS/tree/43416d75d2c82d09c6c6e9221ba730f5c8440211), pinned commit 43416d75d2c82d09c6c6e9221ba730f5c8440211, CC BY 4.0. Historical source window ends 2024-11-01; this is retrospective token/pool context, not a current live feed or full wallet history.");
    supplementalRows.push("");
  }

  if (Object.keys(pumpFunHistory).length) {
    supplementalRows.push("### Pump.fun provider evidence (descriptive, not a wallet-wide rug verdict)");
    supplementalRows.push("- Wallet profile status: " + text(pumpFunProfile.status) + "; data as of " + text(pumpFunProfile.dataAsOf));
    supplementalRows.push("- Provider activity class: " + text(pumpFunProfile.walletClass) + "; " + text(pumpFunProfile.why));
    supplementalRows.push("- Provider PnL / SOL in / SOL out: " + text(pumpFunProfile.pnlSol) + " / " + text(pumpFunProfile.putInSol) + " / " + text(pumpFunProfile.tookOutSol) + " SOL");
    supplementalRows.push("- Coins / first seen: " + text(pumpFunProfile.coins) + " / " + text(pumpFunProfile.firstSeen, ""));
    supplementalRows.push("- Wallet summary: " + text(pumpFunProfile.summary));
    const recentProfile = asRecord(pumpFunProfile.recent);
    if (Object.keys(recentProfile).length) supplementalRows.push("- Recent activity: " + text(recentProfile.tradesPerDay) + " trades/day; median hold " + text(recentProfile.medianHoldSeconds) + " seconds; fast share " + formatPercent(recentProfile.fastShare) + "; snipe share " + formatPercent(recentProfile.snipeShare) + "; flip share " + formatPercent(recentProfile.flipShare));
    supplementalRows.push("- Deployer history status: " + text(pumpFunDeployer.status) + "; data as of " + text(pumpFunDeployer.dataAsOf));
    if (Object.keys(pumpFunDeployerRecord).length) {
      supplementalRows.push("- Launches / graduations: " + text(pumpFunDeployerRecord.launches) + " / " + text(pumpFunDeployerRecord.graduations) + "; graduation rate " + formatPercent(pumpFunDeployerRecord.graduationRate) + "; best first-day peak " + text(pumpFunDeployerRecord.bestPeakUsd));
    }
    const last90 = asRecord(pumpFunDeployer.last90Days);
    if (Object.keys(last90).length) supplementalRows.push("- Last 90 days: " + text(last90.launchesMeasured) + " measured launches; " + text(last90.deadNextDay) + " provider-marked dead next day; share " + formatPercent(last90.deadShare));
    for (const launchValue of asArray(pumpFunDeployer.recentLaunches)) {
      const launch = asRecord(launchValue);
      const mint = rawText(launch.mint, "");
      const mintLabel = text(mint, "");
      supplementalRows.push("- Recent launch " + (mint ? "[" + mintLabel + "](<https://solscan.io/token/" + encodeURIComponent(mint) + ">)" : "mint not recorded") + ": created " + text(launch.created) + "; graduated " + text(launch.graduated) + "; provider dead-next-day " + text(launch.deadNextDay) + "; 24h peak " + text(launch.peakMult24h));
    }
    for (const checkValue of asArray(pumpFunHistory.launchChecks)) {
      const check = asRecord(checkValue);
      supplementalRows.push("- Launch check " + text(check.mint) + ": " + text(check.status) + "; " + asArray(check.flags).map((flagValue) => { const flag = asRecord(flagValue); return text(flag.flag) + " — " + text(flag.says); }).join("; "));
    }
    supplementalRows.push("- Funding walk status: " + text(pumpFunFundingWalk.status) + "; completed " + text(pumpFunFundingWalk.walkedAt) + "; " + text(pumpFunFundingWalk.answer));
    for (const hopValue of asArray(pumpFunFundingWalk.hops)) {
      const hop = asRecord(hopValue);
      const signature = rawText(hop.signature, "");
      supplementalRows.push("- Funding hop: " + text(hop.wallet) + " funded by " + text(hop.funder) + "; " + text(hop.amountSol) + " SOL via " + text(hop.method) + " at " + text(hop.at, "") + (signature ? " · [transaction](<https://solscan.io/tx/" + encodeURIComponent(signature) + ">)" : ""));
    }
    supplementalRows.push("- Funding-walk stop: " + text(pumpFunFundingWalk.stopReason) + "; " + text(pumpFunFundingWalk.stopWhy));
    supplementalRows.push("Pump.fun provider classes, deployer statistics and funding paths are contextual leads only. They do not establish wallet intent, common ownership or rug participation.");
    supplementalRows.push("");
  }
  if ([tokenSupplement.activity, tokenSupplement.marketHistory, tokenSupplement.walletCohortIntelligence].some((value) => value !== undefined && value !== null)) {
    supplementalRows.push("### Token activity sample");
    supplementalRows.push("- Trades: " + text(tokenActivity.tradeCount, "Not recorded") + " across a requested " + text(tokenActivity.requestedWindowDays, "unknown") + "-day window; verified window: " + (tokenActivity.windowVerified === true ? "yes" : "no"));
    supplementalRows.push("- Buys / sells: " + text(tokenActivity.buyCount, "Not recorded") + " / " + text(tokenActivity.sellCount, "Not recorded"));
    supplementalRows.push("- Priced buy / sell coverage: " + formatPercent(tokenActivity.buyVolumeCoverage) + " / " + formatPercent(tokenActivity.sellVolumeCoverage));
    supplementalRows.push("- Pagination complete: " + (tokenActivity.paginationComplete === true ? "yes" : "no or unknown") + "; sender coverage: " + formatPercent(tokenActivity.senderCoverage));
    supplementalRows.push("");
    supplementalRows.push("### Market history");
    supplementalRows.push("- Source: " + text(tokenMarketHistory.source) + "; candles: " + text(tokenMarketHistory.points, "Not recorded") + " / " + text(tokenMarketHistory.requestedDays, "Not recorded") + " requested days");
    supplementalRows.push("- Range: " + text(tokenMarketHistory.startDate) + " to " + text(tokenMarketHistory.endDate) + "; complete: " + (tokenMarketHistory.complete === true ? "yes" : "no or unknown") + "; truncated: " + (tokenMarketHistory.historyTruncated === true ? "yes" : "no"));
    supplementalRows.push("");
    supplementalRows.push("### Wallet-cohort review signals");
    if (cohortSignals.length) {
      for (const signal of cohortSignals) supplementalRows.push("- " + text(signal.label, "Cohort signal") + ": " + text(signal.summary, "No summary recorded") + " · threshold: " + text(signal.threshold));
    } else supplementalRows.push("- No cohort signal was recorded in the saved case.");
    supplementalRows.push(text(cohort.interpretation, ""));
    supplementalRows.push("");
  }

  if (hasSecondaryMarketSnapshot) {
    supplementalRows.push("### Secondary DEX Screener market snapshot (not risk-scored)");
    supplementalRows.push("- Retrieved: " + text(secondaryMarket.retrievedAt) + "; DEX: " + text(secondaryMarket.dexId) + "; pair: " + text(secondaryMarket.pairAddress));
    supplementalRows.push("- Price / liquidity / 24h volume: $" + text(secondaryMarket.priceUsd) + " / $" + text(secondaryMarket.liquidityUsd) + " / $" + text(secondaryMarket.volume24hUsd));
    supplementalRows.push("- 24h buys / sells / price change: " + text(secondaryMarket.buys24h) + " / " + text(secondaryMarket.sells24h) + " / " + text(secondaryMarket.priceChange24hPct) + "%");
    const pairUrl = safeHttpUrl(secondaryMarket.pairUrl);
    if (pairUrl) supplementalRows.push("- [Open source pair](" + "<" + pairUrl + ">)");
    for (const limitation of asArray(secondaryMarket.limitations)) supplementalRows.push("- Source limitation: " + text(limitation));
    supplementalRows.push("This secondary snapshot is contextual only; it does not replace CoinGecko history and does not feed the risk score.");
    supplementalRows.push("");
  }
  const supplementalSection = supplementalRows.length ? ["## Supplemental intelligence", "", ...supplementalRows, ""] : [];
  const sourceSection = observations.length
    ? "The endpoint paths and pagination metadata below are copied from this case's recorded observations. The original provider payloads remain available in the accompanying JSON case export."
    : "No endpoint observation records were attached to this case payload.";
  return [
    "# RugDossier Evidence Report",
    "",
    `- Exported: ${exportedAt}`,
    `- Case ID: ${caseId}`,
    `- Subject: ${name}${symbol ? ` (${symbol})` : ""}`,
    `- Subject type: ${entityType}`,
    `- Address: ${subjectLink ? `[${addressLabel}](<${subjectLink}>)` : "Not recorded"}`,
    `- Case status: ${caseStatus}`,
    `- Case created: ${createdAt}`,
    `- Case updated: ${updatedAt}`,
    "",
    "## Assessment",
    "",
    `- Verdict: **${verdict}**`,
    `- Confidence: ${confidence}`,
    `- Eligible evidence coverage: ${coverage}`,
    "",
    "The assessment is an evidence-led interpretation of the returned sample, not a finding of intent or legal wrongdoing. Review the source observations and limitations before relying on it.",
    "",
    `## Evidence items (${evidence.length})`,
    "",
    ...(evidenceRows.length ? evidenceRows : ["No evidence items were returned for this case."]),
    "",
    ...supplementalSection,
    `## Source observations (${observations.length})`,
    "",
    sourceSection,
    "",
    "| Provider | Recorded endpoint | Completeness | Source event time | Retrieved at | Pagination metadata |",
    "|---|---|---|---|---|---|",
    ...(observationRows.length ? observationRows : ["| Provider not recorded | None recorded | unknown | Not recorded | Not recorded | No observation data |"]),
    "",
    "## Limitations",
    "",
    ...(limitations.length ? limitations.map((item) => `- ${item}`) : ["- No explicit limitations were attached to the assessment payload. This absence is not evidence of complete coverage."]),
    "",
    "## Interpretation safeguards",
    "",
    "- No match or no detected pattern does not establish that a wallet or token is safe.",
    "- A bounded sample is not lifetime chain history.",
    "- Observed associations do not establish common ownership, coordination, intent or causation.",
    "- Missing or unavailable data is not treated as zero activity.",
    "",
    "Generated by RugDossier. The accompanying JSON export is the canonical structured case record.",
    "",
  ].join("\n");
}
