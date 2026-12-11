import { assessFindings } from "@rogue-police/forensics";
import {
  persistInvestigationCase,
  type D1Database,
  type ObservationInput,
} from "./storage";

export interface CoinGeckoWalletSource {
  getWalletBalances(address: string): Promise<unknown>;
  getWalletTrades(address: string): Promise<unknown>;
  getWalletTransfers(address: string): Promise<unknown>;
  getWalletPnl(address: string): Promise<unknown>;
}

type EndpointKey = "balances" | "trades" | "transfers" | "pnl";
interface WalletCall {
  key: EndpointKey;
  endpoint: string;
  ok: boolean;
  payload: unknown;
  reason?: string;
  status?: number;
}

const ADDRESS_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function number(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function rows(payload: unknown, keys: string[]): unknown[] {
  const root = record(payload);
  if (Array.isArray(root.data)) return root.data;
  const attrs = record(record(root.data).attributes);
  for (const key of keys) if (Array.isArray(attrs[key])) return attrs[key] as unknown[];
  return [];
}

function attributes(payload: unknown): Record<string, unknown> {
  const data = record(record(payload).data);
  return record(data.attributes);
}

async function capture(
  key: EndpointKey,
  endpoint: string,
  run: () => Promise<unknown>,
): Promise<WalletCall> {
  try {
    return { key, endpoint, ok: true, payload: await run() };
  } catch (error) {
    const status = typeof error === "object" && error !== null && "status" in error
      ? Number((error as { status: unknown }).status) || 0
      : 0;
    return {
      key,
      endpoint,
      ok: false,
      payload: null,
      status,
      reason: error instanceof Error ? error.message : "CoinGecko request failed.",
    };
  }
}

/**
 * Independent wallet profile. This first version stores source observations and
 * descriptive provider metrics only. It deliberately emits no safety verdict:
 * endpoint pagination and historical coverage have not yet been fully audited.
 */
export async function investigateWallet(
  db: D1Database,
  client: CoinGeckoWalletSource,
  address: string,
  actorId?: string | null,
) {
  if (!ADDRESS_PATTERN.test(address)) throw new Error("Invalid Solana wallet address.");

  const calls = await Promise.all([
    capture("balances", `/onchain/wallets/${address}/balances?networks=solana`, () => client.getWalletBalances(address)),
    capture("trades", `/onchain/networks/solana/wallets/${address}/trades`, () => client.getWalletTrades(address)),
    capture("transfers", `/onchain/networks/solana/wallets/${address}/transfers`, () => client.getWalletTransfers(address)),
    capture("pnl", `/onchain/wallets/${address}/pnl?networks=solana`, () => client.getWalletPnl(address)),
  ]);

  const observations: ObservationInput[] = calls.map((call) => ({
    entity: { type: "wallet", address },
    endpoint: call.endpoint,
    retrievedAt: new Date().toISOString(),
    payload: call.ok ? call.payload : { error: { status: call.status ?? 0, reason: call.reason ?? "Unavailable" } },
    pagination: {},
    completeness: call.ok ? "unknown" : "unavailable",
  }));

  const balanceRows = rows(calls.find((call) => call.key === "balances")?.payload, ["token_balances", "balances"]);
  const tradeRows = rows(calls.find((call) => call.key === "trades")?.payload, ["trades"]);
  const transferRows = rows(calls.find((call) => call.key === "transfers")?.payload, ["transfers"]);
  const pnlAttrs = attributes(calls.find((call) => call.key === "pnl")?.payload);
  const successful = calls.filter((call) => call.ok);
  const assessment = assessFindings([]);

  const persisted = await persistInvestigationCase(db, {
    subject: { type: "wallet", address },
    status: successful.length === 0 ? "failed" : "partial",
    assessment,
    methodologyVersion: "rp-wallet-observation-v1",
    methodologyDescription: "Independent Solana wallet source capture. Descriptive metrics only; no behavioural risk conclusion until pagination, history depth and field semantics are validated.",
    methodologyConfiguration: {
      version: "rp-wallet-observation-v1",
      provider: "CoinGecko",
      network: "solana",
      verdictPolicy: "INSUFFICIENT DATA until behavioural evidence and source coverage are validated",
      limitations: [
        "Successful endpoint responses are not proof of complete history.",
        "Trade and transfer cursor pagination is not yet traversed.",
        "PnL is descriptive and is not, by itself, evidence of manipulation.",
        "Wallet similarity or shared counterparties do not establish common ownership.",
      ],
    },
    observations,
    evidence: [],
    findings: [],
    actorId,
  });

  return {
    investigationId: persisted.investigationId,
    status: successful.length === 4 ? "partial" as const : successful.length > 0 ? "partial" as const : "failed" as const,
    wallet: {
      address,
      balanceAssetCount: balanceRows.length,
      observedTradeCount: tradeRows.length,
      observedTransferCount: transferRows.length,
      realizedPnlUsd: number(pnlAttrs.total_realized_pnl_usd),
      unrealizedPnlUsd: number(pnlAttrs.total_unrealized_pnl_usd),
      pnlTokenCount: number(pnlAttrs.total_tokens),
    },
    assessment,
    provider: {
      successfulEndpoints: successful.map((call) => call.endpoint),
      unavailableEndpoints: calls.filter((call) => !call.ok).map((call) => ({
        endpoint: call.endpoint,
        status: call.status ?? 0,
        reason: call.reason ?? "Unavailable",
      })),
      coverage: Number((successful.length / calls.length).toFixed(3)),
      historyCompleteness: "unknown",
      paginationComplete: false,
    },
  };
}

export function isValidSolanaWallet(value: string): boolean {
  return ADDRESS_PATTERN.test(value);
}
