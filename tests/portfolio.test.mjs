import test from "node:test";
import assert from "node:assert/strict";
import { amount, kind, monthKey, history } from "../app/dashboard/portfolio.ts";

const row = (type, tx_date, grams) => ({ type, tx_date, grams, usd: null });
const balance = { deposit_grams: "100", profit_grams: 3.5, withdrawn_grams: 10, total_grams: 93.5, total_usd: null, gold_price_18k_usd: null };
const ledger = [
  row("profit", "2026-03-02", "1.5"), row("withdraw", "2026-03-01", "-10"),
  row("profit", "2026-01-08", 2), row("deposit", "2026-01-01", "100"),
];
test("preserves zeros, numeric strings and absent values", () => {
  assert.equal(amount("0"), 0);
  assert.equal(amount("2.125"), 2.125);
  assert.equal(amount(null), null);
  assert.equal(amount(" "), null);
  assert.equal(amount("not available"), null);
});
test("uses dated credits and deducts withdrawals exactly once", () => {
  const h = history(ledger, "2026-03", balance);
  assert.equal(h.reconciled, true);
  assert.equal(h.monthProfit, 1.5);
  assert.deepEqual(h.points, [
    { period: "2026-01", holdings: 102, profit: 2 },
    { period: "2026-02", holdings: 102, profit: null },
    { period: "2026-03", holdings: 93.5, profit: 1.5 },
  ]);
});
test("does not label non-reconciling history as verified balances", () => {
  const h = history(ledger, "2026-03", { ...balance, deposit_grams: 101 });
  assert.equal(h.reconciled, false);
  assert.equal(h.points.at(-1).holdings, 93.5);
});
test("missing or unknown records do not become credits or balances", () => {
  const h = history([...ledger, row("profit", "2026-03-04", null), row("other", "2026-03-05", 9)], "2026-03", balance);
  assert.equal(h.unknownProfit, true);
  assert.equal(h.incomplete, true);
  assert.equal(h.reconciled, false);
  assert.equal(history([], "2026-03", balance).monthProfit, null);
  assert.equal(kind("Monthly Profit"), "profit");
  assert.equal(monthKey("2026-02-30"), null);
});
test("zero or negative recorded profit is distinct from no credit", () => {
  assert.equal(history([row("profit", "2026-03-01", 0)], "2026-03").monthProfit, 0);
  assert.equal(history([row("profit", "2026-03-01", -2)], "2026-03").monthProfit, -2);
});
