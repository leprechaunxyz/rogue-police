import test from "node:test";
import assert from "node:assert/strict";
import { aggregateSolrpdsCsv } from "./build-solrpds-token-index.mjs";

const header = "LIQUIDITY_POOL_ADDRESS,MINT,TOTAL_ADDED_LIQUIDITY,TOTAL_REMOVED_LIQUIDITY,NUM_LIQUIDITY_ADDS,NUM_LIQUIDITY_REMOVES,ADD_TO_REMOVE_RATIO,LAST_POOL_ACTIVITY_TIMESTAMP,FIRST_POOL_ACTIVITY_TIMESTAMP,LAST_SWAP_TIMESTAMP,LAST_SWAP_TX_ID,INACTIVITY_STATUS";
const csv = [
  header,
  "Pool11111111111111111111111111111111111111111,Mint1111111111111111111111111111111111111111,100,90,2,1,1.1,2024-01-02 00:00:00.000,2024-01-01 00:00:00.000,2024-01-02 00:00:00.000,Signature111111111111111111111111111111111111111111111111111111111111,Inactive",
  "Pool22222222222222222222222222222222222222222,Mint1111111111111111111111111111111111111111,100,10,2,1,10,2024-01-03 00:00:00.000,2024-01-01 00:00:00.000,2024-01-03 00:00:00.000,Signature222222222222222222222222222222222222222222222222222222222222,Active",
  "Pool11111111111111111111111111111111111111111,Mint1111111111111111111111111111111111111111,100,90,2,1,1.1,2024-01-04 00:00:00.000,2024-01-01 00:00:00.000,2024-01-04 00:00:00.000,Signature333333333333333333333333333333333333333333333333333333333333,Inactive",
  "Pool33333333333333333333333333333333333333333,Mint2222222222222222222222222222222222222222,100,10,2,1,10,2024-01-03 00:00:00.000,2024-01-01 00:00:00.000,2024-01-03 00:00:00.000,Signature444444444444444444444444444444444444444444444444444444444444,Active",
].join("\n");

test("aggregates pool inactivity by mint and keeps the latest pool snapshot", () => {
  const result = aggregateSolrpdsCsv([csv]);
  const mint = result.tokens.Mint1111111111111111111111111111111111111111;
  assert.equal(result.tokenCount, 2);
  assert.equal(mint.poolPairsObserved, 2);
  assert.equal(mint.inactivePoolPairs, 1);
  assert.equal(mint.activePoolPairs, 1);
  assert.equal(mint.inactivityShare, 0.5);
  assert.equal(mint.samplePools.find((pool) => pool.poolAddress.startsWith("Pool111")).lastSwapSignature, "Signature333333333333333333333333333333333333333333333333333333333333");
});

test("records source semantics and never promotes inactivity to a rug verdict", () => {
  const result = aggregateSolrpdsCsv([csv]);
  const mint = result.tokens.Mint1111111111111111111111111111111111111111;
  assert.equal(result.source.license, "CC BY 4.0");
  assert.match(mint.interpretation, /does not establish/i);
  assert.match(result.source.labelSemantics, /not a verified wallet label/i);
});

test("handles quoted CSV fields containing commas", () => {
  const quoted = [
    header,
    '"Pool,Quoted111111111111111111111111111111111111', "Mint3333333333333333333333333333333333333333", "100", "20", "2", "1", "5", "2024-01-02 00:00:00.000", "2024-01-01 00:00:00.000", "2024-01-02 00:00:00.000", "Signature555555555555555555555555555555555555555555555555555555555555", "Active"
  ].join(",");
  const result = aggregateSolrpdsCsv([quoted]);
  assert.equal(result.tokens.Mint3333333333333333333333333333333333333333.poolPairsObserved, 1);
});
