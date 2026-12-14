type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function text(value: unknown, fallback = "Not recorded"): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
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
  const address = text(subject.address, "");
  const metadata = asRecord(subject.metadata);
  const name = text(metadata.name, entityType === "wallet" ? "Solana wallet" : "Solana token");
  const symbol = text(metadata.symbol, "");
  const caseId = text(investigation.id, "Unknown case");
  const verdict = text(assessment.verdict, "INSUFFICIENT DATA");
  const confidence = text(assessment.confidence, "Not recorded");
  const coverage = formatPercent(assessment.coverage);
  const createdAt = text(investigation.created_at, "Not recorded");
  const updatedAt = text(investigation.updated_at, "Not recorded");
  const caseStatus = text(investigation.status, "Not recorded");
  const limitations = [
    ...asArray(assessment.limitations),
    ...asArray(report.limitations),
  ].map((item) => String(item)).filter(Boolean);
  const evidenceRows = evidence.map((item) => {
    const id = text(item.id, "");
    const link = evidenceLinks.find((candidate) => candidate.evidence_id === id);
    const relatedAddress = text(link?.related_entity_address, "");
    const relatedType = text(link?.related_entity_type, "entity");
    const relatedReference = relatedAddress
      ? `[${relatedAddress}](https://solscan.io/${relatedType === "token" ? "token" : "account"}/${encodeURIComponent(relatedAddress)})`
      : "None linked";
    const observationId = text(item.observation_id, "");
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
      ? Object.entries(pagination).slice(0, 8).map(([key, value]) => `${key}=${String(value)}`).join("; ")
      : "No pagination metadata";
    return `| ${escapeTable(text(item.provider, "Provider not recorded"))} | ${escapeTable(text(item.endpoint))} | ${escapeTable(text(item.completeness, "unknown"))} | ${escapeTable(text(item.event_at, "Not recorded"))} | ${escapeTable(text(item.retrieved_at, "Not recorded"))} | ${escapeTable(paginationSummary)} |`;
  });
  const subjectLink = address
    ? entityType === "wallet"
      ? `https://solscan.io/account/${encodeURIComponent(address)}`
      : `https://solscan.io/token/${encodeURIComponent(address)}`
    : "";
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
    `- Address: ${subjectLink ? `[${address}](${subjectLink})` : "Not recorded"}`,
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
