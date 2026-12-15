const ADDRESS_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const BASE_URL = "https://api.helius.xyz/v1/wallet";
const PAGE_SIZE = 100;
const MAX_PAGES = 5;

export interface HeliusWalletGraphEdge {
  counterparty: string;
  transferCount: number;
  incomingCount: number;
  outgoingCount: number;
  mints: string[];
  symbols: string[];
  lastSeen: number | null;
}

export interface HeliusWalletGraph {
  source: "helius";
  walletAddress: string;
  connectionCount: number;
  transferCount: number;
  pageCount: number;
  paginationComplete: boolean;
  recordsTruncated: boolean;
  paginationIssue: "page_limit" | "missing_cursor" | "missing_pagination" | "missing_data" | null;
  interpretation: string;
  nodes: Array<{ address: string; role: "wallet" | "counterparty"; transferCount: number }>;
  edges: HeliusWalletGraphEdge[];
  connections: [];
}

interface TransferRecord {
  direction?: unknown;
  counterparty?: unknown;
  mint?: unknown;
  symbol?: unknown;
  timestamp?: unknown;
}

interface TransfersResponse {
  data?: unknown;
  pagination?: { hasMore?: unknown; nextCursor?: unknown };
}

export class HeliusApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "HeliusApiError";
  }
}

export async function getHeliusWalletGraph(
  address: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<HeliusWalletGraph> {
  if (!ADDRESS_PATTERN.test(address)) throw new Error("Invalid Solana wallet address.");
  if (!apiKey.trim()) throw new Error("Helius API key is required.");

  const aggregates = new Map<string, {
    transferCount: number;
    incomingCount: number;
    outgoingCount: number;
    mints: Set<string>;
    symbols: Set<string>;
    lastSeen: number | null;
  }>();
  let cursor: string | null = null;
  let pageCount = 0;
  let transferCount = 0;
  let hasMore = false;
  let paginationIssue: HeliusWalletGraph["paginationIssue"] = null;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const query = new URLSearchParams({ limit: String(PAGE_SIZE) });
    if (cursor) query.set("cursor", cursor);
    const url = `${BASE_URL}/${encodeURIComponent(address)}/transfers?${query.toString()}`;
    const response = await fetchImpl(url, {
      method: "GET",
      headers: { accept: "application/json", "X-Api-Key": apiKey },
    });
    if (!response.ok) {
      throw new HeliusApiError(`Helius Wallet API request failed with HTTP ${response.status}.`, response.status);
    }
    const payload = await response.json() as TransfersResponse;
    pageCount += 1;
    if (!Array.isArray(payload.data)) {
      hasMore = true;
      paginationIssue = "missing_data";
      break;
    }
    const rows = payload.data as TransferRecord[];
    transferCount += rows.length;

    for (const transfer of rows) {
      const counterparty = typeof transfer.counterparty === "string" ? transfer.counterparty : "";
      if (!ADDRESS_PATTERN.test(counterparty) || counterparty === address) continue;
      const aggregate = aggregates.get(counterparty) ?? {
        transferCount: 0,
        incomingCount: 0,
        outgoingCount: 0,
        mints: new Set<string>(),
        symbols: new Set<string>(),
        lastSeen: null,
      };
      aggregate.transferCount += 1;
      if (transfer.direction === "in") aggregate.incomingCount += 1;
      if (transfer.direction === "out") aggregate.outgoingCount += 1;
      if (typeof transfer.mint === "string" && transfer.mint) aggregate.mints.add(transfer.mint);
      if (typeof transfer.symbol === "string" && transfer.symbol) aggregate.symbols.add(transfer.symbol);
      const timestamp = typeof transfer.timestamp === "number" && Number.isFinite(transfer.timestamp)
        ? transfer.timestamp
        : null;
      if (timestamp !== null && (aggregate.lastSeen === null || timestamp > aggregate.lastSeen)) {
        aggregate.lastSeen = timestamp;
      }
      aggregates.set(counterparty, aggregate);
    }

    const pagination = payload.pagination;
    if (!pagination || typeof pagination.hasMore !== "boolean") {
      hasMore = true;
      paginationIssue = "missing_pagination";
      break;
    }
    hasMore = pagination.hasMore;
    const nextCursor = typeof pagination.nextCursor === "string" && pagination.nextCursor
      ? pagination.nextCursor
      : null;
    if (!hasMore) break;
    if (!nextCursor) {
      // The provider says more records exist but omitted a cursor; completeness is unknown.
      hasMore = true;
      paginationIssue = "missing_cursor";
      break;
    }
    cursor = nextCursor;
  }
  if (hasMore && pageCount >= MAX_PAGES && paginationIssue === null) {
    paginationIssue = "page_limit";
  }

  const edges: HeliusWalletGraphEdge[] = [...aggregates.entries()]
    .map(([counterparty, value]) => ({
      counterparty,
      transferCount: value.transferCount,
      incomingCount: value.incomingCount,
      outgoingCount: value.outgoingCount,
      mints: [...value.mints],
      symbols: [...value.symbols],
      lastSeen: value.lastSeen,
    }))
    .sort((a, b) => b.transferCount - a.transferCount || a.counterparty.localeCompare(b.counterparty));

  return {
    source: "helius",
    walletAddress: address,
    connectionCount: edges.length,
    transferCount,
    pageCount,
    paginationComplete: !hasMore,
    recordsTruncated: hasMore,
    paginationIssue,
    interpretation: "Helius-parsed on-chain token transfers. Edges show observed transfer counterparties only; they do not establish common ownership, identity, control, intent, or coordination. Values are not summed across different token mints.",
    nodes: [
      { address, role: "wallet", transferCount },
      ...edges.map((edge) => ({
        address: edge.counterparty,
        role: "counterparty" as const,
        transferCount: edge.transferCount,
      })),
    ],
    edges,
    connections: [],
  };
}
