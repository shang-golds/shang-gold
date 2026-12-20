// Synthetic-only on Vercel previews or an explicitly opted-in local build.
// This module never initializes or queries Supabase.
import { NextResponse } from "next/server";

export function isDemo() {
  return process.env.VERCEL
    ? process.env.VERCEL_ENV !== "production" || process.env.VERCEL_GIT_COMMIT_REF === "redesign-v2"
    : process.env.SHANG_DEMO === "1";
}
export const sampleCookie = "shang_preview";
export const sampleSession = "sample-investor";
export function demoJson(body: object, status = 200) {
  return NextResponse.json({ ...body, demo: true }, { status, headers: { "Cache-Control": "private, no-store" } });
}
export const investor = { full_name: "Alex Morgan", investor_number: 9001 };
export function sampleLedger() {
  const now = new Date();
  const date = (monthsAgo: number) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, 1)).toISOString().slice(0, 10);
  return [
    { type: "profit", tx_date: date(0), grams: 3.6, usd: null },
    { type: "withdraw", tx_date: date(1), grams: 14, usd: null },
    { type: "profit", tx_date: date(1), grams: 3.3, usd: null },
    { type: "profit", tx_date: date(2), grams: 2.8, usd: null },
    { type: "deposit", tx_date: date(2), grams: 42, usd: null },
    { type: "profit", tx_date: date(3), grams: 2.4, usd: null },
    { type: "deposit", tx_date: date(4), grams: 28, usd: null },
    { type: "profit", tx_date: date(4), grams: 1.9, usd: null },
    { type: "deposit", tx_date: date(5), grams: 96, usd: null },
    { type: "deposit", tx_date: date(8), grams: 65, usd: null },
  ];
}
export const sampleBalance = {
  deposit_grams: 231, profit_grams: 14, withdrawn_grams: 14, total_grams: 231,
  gold_price_18k_usd: 96.42, total_usd: 22273.02, price_source: "Illustrative quote",
};
