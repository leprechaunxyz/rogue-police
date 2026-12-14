#!/usr/bin/env node
/**
 * Build a compact token/pool-history index from the public SolRPDS CC BY 4.0 CSVs.
 *
 * This is a token/pool research index, NOT a wallet blacklist or confirmed-rug feed.
 * Run: node scripts/build-solrpds-token-index.mjs [--output path] [--years 2021,2022,2023,2024]
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const SOURCE_COMMIT = "43416d75d2c82d09c6c6e9221ba730f5c8440211";
const SOURCE_ROOT = `https://raw.githubusercontent.com/DeFiLabX/SolRPDS/${SOURCE_COMMIT}/dataset/CSV`;
const SOURCE_FILES = {
  "2021": "2021.csv",
  "2022": "2022.csv",
  "2023": "2023.csv",
  "2024": "Jan_2024-Nov_2024.csv",
};
const DEFAULT_OUTPUT = "apps/web/public/data/solrpds-token-history.json";

function parseCsvLine(line) {
  const fields = [];
  let value = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        value += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        value += char;
      }
    } else if (char === '"' && value.length === 0) {
      quoted = true;
    } else if (char === ",") {
      fields.push(value);
      value = "";
    } else {
      value += char;
    }
  }
  fields.push(value);
  return fields;
}

export function aggregateSolrpdsCsv(csvTexts) {
  const byMint = new Map();
  let sourceRows = 0;
  for (const csvText of csvTexts) {
    const lines = csvText.split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) continue;
    const headers = parseCsvLine(lines[0]);
    const index = Object.fromEntries(headers.map((header, i) => [header, i]));
    const required = ["LIQUIDITY_POOL_ADDRESS", "MINT", "INACTIVITY_STATUS", "LAST_POOL_ACTIVITY_TIMESTAMP"];
    if (required.some((key) => index[key] === undefined)) {
      throw new Error("SolRPDS CSV is missing required columns.");
    }
    for (const line of lines.slice(1)) {
      const values = parseCsvLine(line);
      const get = (key) => values[index[key]] ?? "";
      const mint = get("MINT").trim();
      const pool = get("LIQUIDITY_POOL_ADDRESS").trim();
      if (!mint || !pool) continue;
      const statusRaw = get("INACTIVITY_STATUS").trim().toLowerCase();
      const status = statusRaw === "inactive" ? "inactive" : statusRaw === "active" ? "active" : "unknown";
      const row = {
        poolAddress: pool,
        status,
        lastPoolActivityAt: get("LAST_POOL_ACTIVITY_TIMESTAMP").trim() || null,
        firstPoolActivityAt: get("FIRST_POOL_ACTIVITY_TIMESTAMP").trim() || null,
        lastSwapAt: get("LAST_SWAP_TIMESTAMP").trim() || null,
        lastSwapSignature: get("LAST_SWAP_TX_ID").trim().replace(/^"|"$/g, "") || null,
      };
      const pools = byMint.get(mint) ?? new Map();
      const previous = pools.get(pool);
      const previousTime = previous?.lastPoolActivityAt ?? "";
      if (!previous || (row.lastPoolActivityAt ?? "") >= previousTime) pools.set(pool, row);
      byMint.set(mint, pools);
      sourceRows += 1;
    }
  }

  const tokens = {};
  for (const [mint, poolsMap] of byMint) {
    const pools = [...poolsMap.values()];
    const inactive = pools.filter((pool) => pool.status === "inactive").length;
    const active = pools.filter((pool) => pool.status === "active").length;
    const known = inactive + active;
    const samplePools = pools
      .slice()
      .sort((a, b) => Number(b.status === "inactive") - Number(a.status === "inactive") ||
        String(b.lastPoolActivityAt ?? "").localeCompare(String(a.lastPoolActivityAt ?? "")))
      .slice(0, 5);
    tokens[mint] = {
      poolPairsObserved: pools.length,
      inactivePoolPairs: inactive,
      activePoolPairs: active,
      unknownPoolPairs: pools.length - known,
      inactivityShare: known ? Number((inactive / known).toFixed(4)) : null,
      latestPoolActivityAt: pools.map((pool) => pool.lastPoolActivityAt).filter(Boolean).sort().at(-1) ?? null,
      samplePools,
      interpretation: "Historical pool inactivity is a token/pool research signal. It does not establish that every pool or the token itself was a rug pull, and it says nothing by itself about a wallet's role.",
    };
  }

  return {
    schemaVersion: "1.0.0",
    source: {
      name: "SolRPDS",
      repository: "https://github.com/DeFiLabX/SolRPDS",
      commit: SOURCE_COMMIT,
      license: "CC BY 4.0",
      attribution: "Data from SolRPDS (Alhaidari et al., CODASPY 2025), licensed CC BY 4.0.",
      observationWindow: "2021-02-12 through 2024-11-01",
      labelSemantics: "INACTIVITY_STATUS describes historical pool inactivity; it is not a verified wallet label or a definitive rug-pull verdict.",
    },
    generatedAt: new Date().toISOString(),
    sourceRows,
    tokenCount: Object.keys(tokens).length,
    tokens,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const outputIndex = args.indexOf("--output");
  const yearsIndex = args.indexOf("--years");
  const output = resolve(outputIndex >= 0 ? args[outputIndex + 1] : DEFAULT_OUTPUT);
  const years = yearsIndex >= 0
    ? args[yearsIndex + 1].split(",").map((year) => year.trim())
    : Object.keys(SOURCE_FILES);
  const csvTexts = [];
  for (const year of years) {
    const filename = SOURCE_FILES[year];
    if (!filename) throw new Error(`Unsupported SolRPDS year: ${year}`);
    const url = `${SOURCE_ROOT}/${filename}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`SolRPDS download failed for ${year}: HTTP ${response.status}`);
    csvTexts.push(await response.text());
    process.stderr.write(`Downloaded SolRPDS ${year} CSV.\n`);
  }
  const index = aggregateSolrpdsCsv(csvTexts);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(index));
  process.stdout.write(`Wrote ${index.tokenCount} token summaries from ${index.sourceRows} source rows to ${output}\n`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
