import { describe, expect, it } from "vitest";
import { sortTokenHolders, summarizeLinkedWallets } from "./linked-wallet-report";

describe("sortTokenHolders", () => {
  it("sorts every returned holder by descending amount and rebuilds continuous ranks", () => {
    const sorted = sortTokenHolders([
      { rank: 8, address: "wallet-c", amount: "12", percentage: 1, value: null, label: null },
      { rank: 1, address: "wallet-a", amount: "100", percentage: 9, value: null, label: null },
      { rank: 5, address: "wallet-b", amount: "12", percentage: 1, value: null, label: null },
    ]);

    expect(sorted.map((holder) => holder.address)).toEqual(["wallet-a", "wallet-b", "wallet-c"]);
    expect(sorted.map((holder) => holder.rank)).toEqual([1, 2, 3]);
  });

  it("uses stable rank and address ordering when amounts tie", () => {
    const sorted = sortTokenHolders([
      { rank: 2, address: "wallet-b", amount: "10", percentage: null, value: null, label: null },
      { rank: 1, address: "wallet-a", amount: "10", percentage: null, value: null, label: null },
    ]);
    expect(sorted.map((holder) => holder.address)).toEqual(["wallet-a", "wallet-b"]);
  });
});

describe("summarizeLinkedWallets", () => {
  it("marks a majority of questionable classified wallets red", () => {
    expect(summarizeLinkedWallets([
      { classification: "questionable" },
      { classification: "questionable" },
      { classification: "questionable" },
      { classification: "neutral" },
      { classification: "unknown" },
    ])).toMatchObject({ tone: "danger", questionable: 3, neutral: 1, unknown: 1, total: 5 });
  });

  it("marks a majority of positive classified wallets green", () => {
    expect(summarizeLinkedWallets([
      { classification: "positive" },
      { classification: "positive" },
      { classification: "neutral" },
    ])).toMatchObject({ tone: "positive", positive: 2, neutral: 1 });
  });

  it("keeps neutral, mixed and unknown-only results blue without treating unknown as safe", () => {
    expect(summarizeLinkedWallets([
      { classification: "neutral" },
      { classification: "neutral" },
      { classification: "unknown" },
    ])).toMatchObject({ tone: "neutral", neutral: 2, unknown: 1, classified: 2 });
    expect(summarizeLinkedWallets([
      { classification: "unknown" },
      { classification: "unknown" },
    ])).toMatchObject({ tone: "neutral", unknown: 2, classified: 0 });
    expect(summarizeLinkedWallets([
      { classification: "questionable" },
      { classification: "unknown" },
    ])).toMatchObject({ tone: "danger", questionable: 1, unknown: 1, classified: 1 });
    expect(summarizeLinkedWallets([
      { classification: "positive" },
      { classification: "unknown" },
      { classification: "unknown" },
    ])).toMatchObject({ tone: "positive", positive: 1, unknown: 2, classified: 1 });
  });
});
