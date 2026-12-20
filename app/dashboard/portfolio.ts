export type Numeric = number | string | null;
export type Transaction = {
  tx_date: string;
  type: string;
  grams: Numeric;
  usd: Numeric;
};
export type Balance = {
  deposit_grams: Numeric;
  profit_grams: Numeric;
  withdrawn_grams: Numeric;
  total_grams: Numeric;
  gold_price_18k_usd: Numeric;
  total_usd: Numeric;
  price_source?: string;
};
export type Point = { period: string; holdings: number; profit: number | null };

export function amount(value: Numeric | undefined): number | null {
  if ((typeof value !== "number" && typeof value !== "string") || value === "") return null;
  if (typeof value === "string" && !value.trim()) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function kind(type: string) {
  const normalized = type.toLowerCase().trim().replace(/[ _-]+/g, "");
  if (["deposit", "deposits", "initialdeposit"].includes(normalized)) return "deposit";
  if (["withdraw", "withdrawal", "withdrawals"].includes(normalized)) return "withdrawal";
  if (["profit", "monthlyprofit", "profitcredit"].includes(normalized)) return "profit";
  return "other";
}
const tidy = (n: number) => Number(n.toFixed(8));

export function monthKey(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}(?:$|T| )/.test(value)) return null;
  const parsed = new Date(value.slice(0, 10) + "T00:00:00Z");
  return Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value.slice(0, 10)
    ? null : value.slice(0, 7);
}

export function history(rows: Transaction[], current: string, balance?: Balance | null) {
  const monthly = new Map<string, { delta: number; profit: number; hasProfit: boolean }>();
  let incomplete = false;
  let unknownProfit = false;
  let totalProfit = 0;
  let totalDeposits = 0;
  let totalWithdrawals = 0;
  for (const row of rows) {
    const period = monthKey(row.tx_date);
    const type = kind(row.type);
    const grams = amount(row.grams);
    if (type === "profit" && (grams === null || !period)) unknownProfit = true;
    if (!period || period > current || grams === null || type === "other") {
      incomplete = true;
      continue;
    }
    const entry = monthly.get(period) ?? { delta: 0, profit: 0, hasProfit: false };
    if (type === "deposit") totalDeposits += grams;
    if (type === "withdrawal") totalWithdrawals += Math.abs(grams);
    entry.delta += type === "withdrawal" ? -Math.abs(grams) : grams;
    if (type === "profit") {
      totalProfit += grams;
      entry.profit += grams;
      entry.hasProfit = true;
    }
    monthly.set(period, entry);
  }
  const periods = [...monthly.keys()].sort();
  const points: Point[] = [];
  let running = 0;
  if (periods.length) {
    const [year, month] = periods[0].split("-").map(Number);
    const end = new Date(current + "-01T00:00:00Z");
    const start = new Date(Date.UTC(year, month - 1, 1));
    // Bound chart size without discarding earlier totals.
    const earliest = new Date(Date.UTC(end.getUTCFullYear() - 9, end.getUTCMonth(), 1));
    for (const key of periods) if (key < earliest.toISOString().slice(0, 7)) running += monthly.get(key)!.delta;
    const date = start < earliest ? earliest : start;
    while (date <= end) {
      const period = date.toISOString().slice(0, 7);
      const entry = monthly.get(period);
      running += entry?.delta ?? 0;
      points.push({ period, holdings: tidy(running), profit: entry?.hasProfit ? tidy(entry.profit) : null });
      date.setUTCMonth(date.getUTCMonth() + 1);
    }
  }
  const close = (a: Numeric | undefined, b: number) => {
    const v = amount(a);
    return v !== null && Math.abs(v - b) < 0.000001;
  };
  const reconciled = !incomplete && points.length > 0
    && close(balance?.total_grams, running) && close(balance?.profit_grams, totalProfit)
    && close(balance?.deposit_grams, totalDeposits) && close(balance?.withdrawn_grams, totalWithdrawals);
  const month = monthly.get(current);
  return { points, reconciled, incomplete, unknownProfit, monthProfit: month?.hasProfit ? tidy(month.profit) : null };
}
