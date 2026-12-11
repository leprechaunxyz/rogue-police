import Link from "next/link";

export default function HomePage() {
  return (
    <main className="shell">
      <header className="topbar">
        <Link className="wordmark" href="/">ROGUE <span>POLICE</span></Link>
        <span className="status">SOLANA FORENSIC INTELLIGENCE</span>
      </header>
      <section className="hero">
        <p className="eyebrow">INVESTIGATE BEHAVIOUR. CONNECT THE EVIDENCE.</p>
        <h1>Look beyond the token.<br /><span>Follow the behaviour.</span></h1>
        <p className="intro">
          Investigate Solana tokens and wallets through persistent, evidence-led
          analysis. Every finding must show its provenance, confidence and limits.
        </p>
        <div className="search-shell">
          <label htmlFor="mint">TOKEN MINT OR WALLET ADDRESS</label>
          <div className="search-row">
            <input id="mint" name="mint" placeholder="Investigation interface is being wired to the API" disabled />
            <button type="button" disabled>INVESTIGATE ↗</button>
          </div>
          <p className="hint">The frontend shell is intentionally non-functional until typed API contracts and verified provider capabilities are in place.</p>
        </div>
      </section>
      <footer>COINGECKO-EXCLUSIVE DATA · SOLANA ONLY · EVIDENCE BEFORE VERDICT</footer>
    </main>
  );
}
