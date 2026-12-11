"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

type WalletFinding = {
  wallet_address: string;
  pattern: string;
  risk_score: number;
  summary: string;
  evidence: Array<{ token_address: string; symbol: string; realized_pnl_usd: number; drawdown_pct: number }>;
};
type Investigation = {
  token: { address: string; name: string; symbol: string; price_usd: number | null; liquidity_usd: number | null; market_cap_usd: number | null; fdv_usd: number | null };
  verdict: string;
  verdict_reason: string;
  composite_risk_score: number | null;
  token_risk_score: number | null;
  network_risk_score: number | null;
  confidence: string;
  wallets_examined: number;
  collapse_candidates: number;
  token_signals: Array<{ label: string; detail: string }>;
  wallet_findings: WalletFinding[];
  evidence: Array<{ label: string; detail: string }>;
  limitations: string[];
  scanned_at: string;
};
type HistoryItem = { id: string; token_address: string; token_name: string; token_symbol: string; verdict: string; created_at: string };
type WalletInvestigation = {
  investigationId: string;
  status: "partial" | "failed";
  wallet: {
    address: string;
    balanceAssetCount: number;
    observedTradeCount: number;
    observedTransferCount: number;
    realizedPnlUsd: number | null;
    unrealizedPnlUsd: number | null;
    pnlTokenCount: number | null;
  };
  assessment: { verdict: string; confidence: string; coverage: number };
  provider: {
    successfulEndpoints: string[];
    unavailableEndpoints: Array<{ endpoint: string; status: number; reason: string }>;
    coverage: number;
    historyCompleteness: string;
    paginationComplete: boolean;
  };
};

function money(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) return "Unavailable";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: value < 1 ? 6 : 2, notation: value >= 1_000_000 ? "compact" : "standard" }).format(value);
}
function shorten(value: string) { return value.length > 16 ? value.slice(0, 8) + "…" + value.slice(-6) : value; }

export default function InvestigationConsole() {
  const [mint, setMint] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Investigation | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [walletAddress, setWalletAddress] = useState("");
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletError, setWalletError] = useState("");
  const [walletResult, setWalletResult] = useState<WalletInvestigation | null>(null);
  const [v2Available, setV2Available] = useState(false);

  const request = useCallback(async (path: string, init: RequestInit = {}) => {
    let clientId = window.localStorage.getItem("rp_client");
    if (!clientId) {
      clientId = window.crypto.randomUUID();
      window.localStorage.setItem("rp_client", clientId);
    }
    const response = await fetch(path, {
      ...init,
      headers: { "Content-Type": "application/json", "X-RP-Client": clientId, ...init.headers },
      cache: "no-store",
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = typeof payload.error === "string" ? payload.error : payload.error?.message;
      throw new Error(message ?? "The investigation request failed.");
    }
    return payload;
  }, []);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const data = await request("/api/history");
      setHistory(data.items ?? []);
    } catch { setHistory([]); }
    finally { setHistoryLoading(false); }
  }, [request]);

  useEffect(() => {
    let active = true;
    request("/api/v2/health")
      .then((data) => {
        if (active) setV2Available(data.databaseReachable === true && data.coinGeckoConfigured === true);
      })
      .catch(() => { if (active) setV2Available(false); });
    return () => { active = false; };
  }, [request]);

  useEffect(() => {
    let active = true;
    request("/api/history")
      .then((data) => { if (active) setHistory(data.items ?? []); })
      .catch(() => { if (active) setHistory([]); })
      .finally(() => { if (active) setHistoryLoading(false); });
    return () => { active = false; };
  }, [request]);

  async function investigate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setResult(null);
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint.trim())) {
      setError("Enter a valid Solana mint address (32–44 base58 characters).");
      return;
    }
    setLoading(true);
    try {
      const data = await request("/api/scan", { method: "POST", body: JSON.stringify({ token_address: mint.trim() }) });
      setResult(data.result);
      await loadHistory();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Investigation failed.");
    } finally { setLoading(false); }
  }

  async function investigateWallet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setWalletError("");
    setWalletResult(null);
    const address = walletAddress.trim();
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) {
      setWalletError("Enter a valid Solana wallet address (32–44 base58 characters).");
      return;
    }
    setWalletLoading(true);
    try {
      const data = await request("/api/wallet-investigation", {
        method: "POST",
        body: JSON.stringify({ address }),
      });
      setWalletResult(data.result);
    } catch (cause) {
      setWalletError(cause instanceof Error ? cause.message : "Wallet investigation failed.");
    } finally {
      setWalletLoading(false);
    }
  }

  async function openHistory(id: string) {
    setError("");
    setLoading(true);
    try {
      const data = await request("/api/scan/" + encodeURIComponent(id));
      setResult(data.result);
      setMint(data.result.token.address);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load that investigation.");
    } finally { setLoading(false); }
  }

  const verdictClass = useMemo(() => {
    if (!result) return "";
    if (result.verdict === "AVOID" || result.verdict === "HIGH RISK") return "danger";
    if (result.verdict === "CAUTION") return "warning";
    if (result.verdict === "LOWER RISK" || result.verdict === "HEALTHY") return "positive";
    return "neutral";
  }, [result]);

  return (
    <main className="console">
      <header className="topbar">
        <Link className="wordmark" href="/">ROGUE <span>POLICE</span></Link>
        <div className="top-meta"><span className="live-dot" /> SOLANA FORENSIC INTELLIGENCE <span className="version">BETA</span></div>
      </header>

      <section className="hero">
        <p className="eyebrow">INVESTIGATE BEHAVIOUR. CONNECT THE EVIDENCE.</p>
        <h1>Look beyond the token.<br /><span>Follow the behaviour.</span></h1>
        <p className="intro">Investigate Solana tokens through liquidity, holder distribution and wallet history. Every conclusion carries its evidence, confidence and known limitations.</p>
        <form className="search-panel" onSubmit={investigate}>
          <label htmlFor="mint">SOLANA TOKEN MINT ADDRESS</label>
          <div className="search-row">
            <input id="mint" autoComplete="off" spellCheck={false} value={mint} onChange={(event) => setMint(event.target.value)} placeholder="Paste token mint address…" />
            <button type="submit" disabled={loading}>{loading ? "INVESTIGATING…" : "INVESTIGATE ↗"}</button>
          </div>
          <div className="form-foot"><span>CoinGecko-exclusive data</span><span>No wallet connection required</span><span>Read-only investigation</span></div>
        </form>
        {v2Available && <form className="search-panel wallet-search-panel" onSubmit={investigateWallet}>
          <label htmlFor="wallet-address">INDEPENDENT SOLANA WALLET INVESTIGATION</label>
          <div className="search-row">
            <input id="wallet-address" autoComplete="off" spellCheck={false} value={walletAddress} onChange={(event) => setWalletAddress(event.target.value)} placeholder="Paste any Solana wallet address…" />
            <button type="submit" disabled={walletLoading}>{walletLoading ? "INVESTIGATING…" : "TRACE WALLET ↗"}</button>
          </div>
          <div className="form-foot"><span>Balances · trades · transfers · PnL</span><span>CoinGecko-exclusive</span><span>Independent of token sampling</span></div>
        </form>}
        {walletError && <div className="error-banner" role="alert">{walletError}</div>}
        {walletLoading && <div className="loading-line"><span /> Capturing CoinGecko wallet observations…</div>}
        {error && <div className="error-banner" role="alert">{error}</div>}
        {loading && <div className="loading-line"><span /> Collecting available CoinGecko evidence and examining wallet history…</div>}
      </section>

      {walletResult && <section className="results" aria-live="polite">
        <div className="section-heading"><div><p className="eyebrow">INDEPENDENT WALLET CASE / {walletResult.investigationId}</p><h2>Wallet intelligence profile</h2></div><span className="coverage-tag">{Math.round(walletResult.provider.coverage * 100)}% endpoint response coverage</span></div>
        <article className="asset-card">
          <div><p className="micro-label">WALLET UNDER INVESTIGATION</p><h3>Solana wallet</h3><p className="address">{walletResult.wallet.address}</p></div>
          <div className="asset-price"><strong>{walletResult.assessment.verdict}</strong><span>No safety verdict inferred</span></div>
        </article>
        <div className="metric-grid">
          <article className="metric-card"><p className="micro-label">TOKEN BALANCES</p><strong>{walletResult.wallet.balanceAssetCount}</strong><p>Assets returned in the current response.</p></article>
          <article className="metric-card"><p className="micro-label">OBSERVED TRADES</p><strong>{walletResult.wallet.observedTradeCount}</strong><p>Returned trade records; cursor pagination not yet traversed.</p></article>
          <article className="metric-card"><p className="micro-label">OBSERVED TRANSFERS</p><strong>{walletResult.wallet.observedTransferCount}</strong><p>Returned transfer records; not a complete lifetime history.</p></article>
        </div>
        <div className="metric-grid two">
          <article className="metric-card"><p className="micro-label">REALISED PnL (PROVIDER)</p><strong>{money(walletResult.wallet.realizedPnlUsd)}</strong><p>Descriptive CoinGecko metric; not proof of trading skill or manipulation.</p></article>
          <article className="metric-card"><p className="micro-label">UNREALISED PnL (PROVIDER)</p><strong>{money(walletResult.wallet.unrealizedPnlUsd)}</strong><p>Current provider-reported estimate for returned Solana wallet data.</p></article>
        </div>
        <article className="panel evidence-panel">
          <div className="panel-heading"><h3>Source coverage and limitations</h3><span>{walletResult.provider.successfulEndpoints.length}/4 endpoints responded</span></div>
          <div className="detail-row"><span>History completeness</span><b>Unknown</b></div>
          <div className="detail-row"><span>Cursor pagination</span><b>Not yet traversed</b></div>
          <div className="detail-row"><span>Verdict</span><b>INSUFFICIENT DATA — behavioural analysis is not yet calibrated</b></div>
          {walletResult.provider.unavailableEndpoints.map((item, index) => <div className="detail-row" key={index}><span>{shorten(item.endpoint)}</span><b>HTTP {item.status}: {item.reason}</b></div>)}
          <div className="limitations"><p className="micro-label">INTERPRETATION RULE</p><p>Wallet PnL, activity counts and transfers are observations, not proof of manipulation. Shared counterparties or timing patterns require corroboration before any coordination claim.</p></div>
        </article>
      </section>}
      {result && <section className="results" aria-live="polite">
        <div className="section-heading"><div><p className="eyebrow">CASE FILE / {new Date(result.scanned_at).toLocaleString()}</p><h2>Investigation results</h2></div><span className="coverage-tag">{result.confidence} confidence</span></div>
        <div className="asset-card">
          <div><p className="micro-label">ASSET UNDER INVESTIGATION</p><h3>{result.token.name} <span>{result.token.symbol}</span></h3><p className="address">{result.token.address}</p></div>
          <div className="asset-price"><strong>{money(result.token.price_usd)}</strong><span>Current observed price</span></div>
        </div>
        <div className="metric-grid">
          <article className="metric-card verdict-card"><p className="micro-label">OVERALL ASSESSMENT</p><strong className={verdictClass}>{result.verdict}</strong><p>{result.verdict_reason}</p></article>
          <article className="metric-card"><p className="micro-label">COMPOSITE RISK</p><strong>{result.composite_risk_score == null ? "—" : result.composite_risk_score + "/100"}</strong><div className="meter"><span style={{ width: (result.composite_risk_score ?? 0) + "%" }} /></div><p>Only scored when legacy coverage gates permit.</p></article>
          <article className="metric-card"><p className="micro-label">WALLETS EXAMINED</p><strong>{result.wallets_examined}</strong><p>{result.collapse_candidates} target-token drawdown candidates</p></article>
        </div>
        <div className="metric-grid two">
          <article className="metric-card"><p className="micro-label">TOKEN RISK</p><strong>{result.token_risk_score == null ? "Unavailable" : result.token_risk_score + "/100"}</strong><p>Liquidity, FDV/market-cap, authority and holder signals.</p></article>
          <article className="metric-card"><p className="micro-label">NETWORK RISK</p><strong>{result.network_risk_score == null ? "Unavailable" : result.network_risk_score + "/100"}</strong><p>Wallet PnL history and sampled drawdown associations.</p></article>
        </div>
        <div className="detail-grid">
          <article className="panel"><div className="panel-heading"><h3>Token signals</h3><span>{result.token_signals.length} signals</span></div>{result.token_signals.length ? result.token_signals.map((item, index) => <div className="detail-row" key={index}><span>{item.label}</span><b>{item.detail}</b></div>) : <p className="muted">No material token signals returned.</p>}<div className="detail-row"><span>Pool liquidity</span><b>{money(result.token.liquidity_usd)}</b></div><div className="detail-row"><span>Market capitalisation</span><b>{money(result.token.market_cap_usd)}</b></div><div className="detail-row"><span>Fully diluted valuation</span><b>{money(result.token.fdv_usd)}</b></div></article>
          <article className="panel"><div className="panel-heading"><h3>Wallet behaviour</h3><span>{result.wallet_findings.length} patterns</span></div>{result.wallet_findings.length ? result.wallet_findings.map((item, index) => <div className="wallet-item" key={item.wallet_address + index}><div className="wallet-title"><b>{item.pattern}</b><span>{item.risk_score}/100</span></div><code>{item.wallet_address}</code><p>{item.summary}</p>{item.evidence.map((evidence, i) => <div className="detail-row" key={i}><span>{evidence.symbol} · {shorten(evidence.token_address)}</span><b>{evidence.drawdown_pct}% drawdown</b></div>)}</div>) : <p className="muted">No sampled wallet matched the current legacy heuristic. This is not proof of safety.</p>}</article>
        </div>
        <article className="panel evidence-panel"><div className="panel-heading"><h3>Evidence coverage</h3><span>Source retrieval</span></div>{result.evidence.map((item, index) => <div className="detail-row" key={index}><span>{item.label}</span><b>{item.detail}</b></div>)}<div className="limitations"><p className="micro-label">IMPORTANT LIMITATIONS</p>{result.limitations.map((item, index) => <p key={index}>— {item}</p>)}</div></article>
      </section>}

      <section className="history-section">
        <div className="section-heading"><div><p className="eyebrow">PERSISTENT CASE MEMORY</p><h2>Recent investigations</h2></div><button className="refresh-button" onClick={() => void loadHistory()} type="button">REFRESH ↻</button></div>
        <div className="history-panel">{historyLoading ? <p className="muted">Loading investigation history…</p> : history.length ? history.map((item) => <button type="button" className="history-item" key={item.id} onClick={() => void openHistory(item.id)}><span><b>{item.token_name || item.token_symbol || "Unknown token"}</b><code>{shorten(item.token_address)}</code></span><span className="history-right"><b>{item.verdict}</b><small>{new Date(item.created_at).toLocaleString()}</small></span></button>) : <p className="muted">No saved investigations in this browser session yet.</p>}</div>
      </section>
      <footer className="footer">ROGUE POLICE <span>·</span> SOLANA ONLY <span>·</span> COINGECKO EXCLUSIVE <span>·</span> EVIDENCE BEFORE VERDICT</footer>
    </main>
  );
}
