export type LinkedWalletClass = "questionable" | "positive" | "neutral" | "unknown";

export type LinkedWalletSummary = {
  questionable: number;
  positive: number;
  neutral: number;
  unknown: number;
  total: number;
  classified: number;
  tone: "danger" | "neutral" | "positive";
};

export function summarizeLinkedWallets(
  wallets: Array<{ classification: LinkedWalletClass }>,
): LinkedWalletSummary {
  const counts = wallets.reduce(
    (summary, wallet) => {
      summary[wallet.classification] += 1;
      return summary;
    },
    { questionable: 0, positive: 0, neutral: 0, unknown: 0 },
  );
  const classified = counts.questionable + counts.positive + counts.neutral;
  const tone = wallets.length === 0
    ? "neutral"
    : counts.questionable / wallets.length > 0.5
      ? "danger"
      : counts.positive / wallets.length > 0.5
        ? "positive"
        : "neutral";

  return { ...counts, total: wallets.length, classified, tone };
}

export type TokenHolderRecord = {
  rank: number;
  address: string;
  amount: string;
  percentage: number | null;
  value: string | null;
  label: string | null;
};

export function sortTokenHolders<T extends TokenHolderRecord>(holders: T[]): T[] {
  return [...holders]
    .sort((a, b) => {
      const amountA = Number(a.amount);
      const amountB = Number(b.amount);
      if (Number.isFinite(amountA) && Number.isFinite(amountB) && amountA !== amountB) {
        return amountB - amountA;
      }
      return a.rank - b.rank || a.address.localeCompare(b.address);
    })
    .map((holder, index) => ({ ...holder, rank: index + 1 }));
}
