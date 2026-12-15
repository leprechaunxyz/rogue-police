#!/usr/bin/env node
/**
 * Build a compact, sharded token/pool-history index from SolRPDS (CC BY 4.0).
 *
 * This is a token/pool research index, NOT a wallet blacklist or confirmed-rug feed.
 * Run: node scripts/build-solrpds-token-index.mjs [--output-dir path] [--years 2021,2022,2023,2024]
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const SOURCE_COMMIT = "43416d75d2c82d09c6c6e9221ba730f5c8440211";
const SOURCE_ROOT = `https://raw.githubusercontent.com/DeFiLabX/SolRPDS/${SOURCE_COMMIT}/dataset/CSV`;
const SOURCE_FILES = {
  "2021": "2021.csv",
  "2022": "2022.csv",
  "2023": "2023.csv",
  "2024": "Jan_2024-Nov_2024.csv",
};
const DEFAULT_OUTPUT_DIR = "apps/web/public/data/solrpds";
const SHARD_COUNT = 16;
const SOURCE = {
  name: "SolRPDS",
  repository: "https://github.com/DeFiLabX/SolRPDS",
  commit: SOURCE_COMMIT,
  license: "CC BY 4.0",
  attribution: "Data from SolRPDS (Alhaidari et al., CODASPY 2025), licensed CC BY 4.0.",
  observationWindow: "2021-02-12 through 2024-11-01",
  labelSemantics: "INACTIVITY_STATUS is a historical pool-inactivity label. It is not a verified wallet label or a definitive rug-pull verdict.",
};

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

function clean(value) {
  const result = String(value ?? "").trim();
  return !result || result.toLowerCase() === "null" ? null : result;
}

export function hashMintToShard(mint) {
  let hash = 2166136261;
  for (let i = 0; i < mint.length; i += 1) {
    hash = Math.imul(hash ^ mint.charCodeAt(i), 16777619) >>> 0;
  }
  return hash % SHARD_COUNT;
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
        lastPoolActivityAt: clean(get("LAST_POOL_ACTIVITY_TIMESTAMP")),
        lastSwapAt: clean(get("LAST_SWAP_TIMESTAMP")),
        lastSwapSignature: clean(get("LAST_SWAP_TX_ID")),
      };
      const pools = byMint.get(mint) ?? new Map();
      const previous = pools.get(pool);
      if (!previous || (row.lastPoolActivityAt ?? "") >= (previous.lastPoolActivityAt ?? "")) {
        pools.set(pool, row);
      }
      byMint.set(mint, pools);
      sourceRows += 1;
    }
  }

  const tokens = {};
  let inactivePoolPairs = 0;
  for (const [mint, poolMap] of byMint) {
    const pools = [...poolMap.values()];
    const inactive = pools.filter((pool) => pool.status === "inactive");
    if (!inactive.length) continue;
    inactivePoolPairs += inactive.length;
    const knownPoolCount = pools.filter((pool) => pool.status === "inactive" || pool.status === "active").length;
    const latest = inactive.slice().sort((a, b) =>
      String(b.lastPoolActivityAt ?? "").localeCompare(String(a.lastPoolActivityAt ?? "")),
    )[0];
    tokens[mint] = {
      inactivePoolCount: inactive.length,
      observedPoolCount: pools.length,
      inactivityShare: knownPoolCount ? Number((inactive.length / knownPoolCount).toFixed(3)) : null,
      latestInactiveActivityAt: latest.lastPoolActivityAt,
      evidence: {
        poolAddress: latest.poolAddress,
        lastPoolActivityAt: latest.lastPoolActivityAt,
        lastSwapAt: latest.lastSwapAt,
        lastSwapSignature: latest.lastSwapSignature,
      },
    };
  }

  return { sourceRows, tokenCount: Object.keys(tokens).length, inactivePoolPairs, tokens };
}

async function main() {
  const args = process.argv.slice(2);
  const outputIndex = args.indexOf("--output-dir");
  const yearsIndex = args.indexOf("--years");
  const outputDir = resolve(outputIndex >= 0 ? args[outputIndex + 1] : DEFAULT_OUTPUT_DIR);
  const years = yearsIndex >= 0
    ? args[yearsIndex + 1].split(",").map((year) => year.trim())
    : Object.keys(SOURCE_FILES);
  const csvTexts = [];
  for (const year of years) {
    const filename = SOURCE_FILES[year];
    if (!filename) throw new Error(`Unsupported SolRPDS year: ${year}`);
    const response = await fetch(`${SOURCE_ROOT}/${filename}`);
    if (!response.ok) throw new Error(`SolRPDS download failed for ${year}: HTTP ${response.status}`);
    csvTexts.push(await response.text());
    process.stderr.write(`Downloaded SolRPDS ${year} CSV.\n`);
  }

  const index = aggregateSolrpdsCsv(csvTexts);
  const generatedAt = new Date().toISOString();
  const shards = Array.from({ length: SHARD_COUNT }, () => ({}));
  for (const [mint, record] of Object.entries(index.tokens)) {
    shards[hashMintToShard(mint)][mint] = record;
  }
  await mkdir(outputDir, { recursive: true });
  const shardPaths = [];
  for (let i = 0; i < SHARD_COUNT; i += 1) {
    const filename = `${String(i).padStart(2, "0")}.json`;
    const path = resolve(outputDir, filename);
    const shard = {
      schemaVersion: "1.0.0",
      source: SOURCE,
      generatedAt,
      shardIndex: i,
      shardCount: SHARD_COUNT,
      tokenCount: Object.keys(shards[i]).length,
      tokens: shards[i],
    };
    await writeFile(path, JSON.stringify(shard));
    shardPaths.push(`/data/solrpds/${filename}`);
  }
  const manifest = {
    schemaVersion: "1.0.0",
    source: SOURCE,
    generatedAt,
    sourceRows: index.sourceRows,
    tokenCount: index.tokenCount,
    inactivePoolPairs: index.inactivePoolPairs,
    shardCount: SHARD_COUNT,
    hash: "FNV-1a 32-bit over UTF-16 code units, modulo 16",
    shards: shardPaths,
  };
  await writeFile(resolve(outputDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  process.stdout.write(`Wrote ${index.tokenCount} inactive-token summaries from ${index.sourceRows} source rows across ${SHARD_COUNT} shards to ${outputDir}\n`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
