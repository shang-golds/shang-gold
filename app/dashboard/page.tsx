"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { amount, history, kind, type Balance, type Point, type Transaction } from "./portfolio";
import s from "./dashboard.module.css";

type Investor = { full_name: string; investor_number: number };
type Tab = "Overview" | "Performance" | "Activity" | "Profile";
type Mode = "holdings" | "profit";
type IconName = Tab | "gold" | "arrow" | "refresh" | "deposit" | "withdrawal" | "profit" | "other" | "logout" | "lock";
const icons: Record<IconName, string> = {
  Overview: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  Performance: "M3 3v18h18M6 15l5-5 4 3 5-6",
  Activity: "M3 6h18M3 12h18M3 18h18m-18-2v4",
  Profile: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  gold: "M7 5h10l5 8-10 8L2 13zM2 13h20M7 5l5 16 5-16",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  refresh: "M20 7v5h-5M4 17v-5h5M4 12a8 8 0 0 1 13-6l3 6M20 12a8 8 0 0 1-13 6l-3-6",
  deposit: "M12 5v13m-5-5 5 5 5-5M5 21h14",
  withdrawal: "M12 18V5m-5 5 5-5 5 5M5 21h14",
  profit: "m3 16 6-6 4 4 7-7m-5 0h5v5",
  other: "M5 12h14",
  logout: "M10 17l5-5-5-5m5 5H3m10-8h7v16h-7",
  lock: "M6 11h12v10H6zm3 0V7a3 3 0 0 1 6 0v4",
};
const tabs: Tab[] = ["Overview", "Performance", "Activity", "Profile"];
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4, minimumFractionDigits: 2 });
const compact = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const monthName = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
const dayName = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const baghdadMonth = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Baghdad", year: "numeric", month: "2-digit" });
function nowMonth() {
  const parts = baghdadMonth.formatToParts();
  return parts.find(p => p.type === "year")!.value + "-" + parts.find(p => p.type === "month")!.value;
}
function grams(value: Parameters<typeof amount>[0]) {
  const n = amount(value);
  return n === null ? "Unavailable" : number.format(n) + " g";
}
function usd(value: Parameters<typeof amount>[0]) {
  const n = amount(value);
  return n === null ? "Unavailable" : dollars.format(n);
}
function labelMonth(period: string) { return monthName.format(new Date(period + "-01T00:00:00Z")); }
function labelDate(date: string) {
  const time = new Date(date.slice(0, 10) + "T00:00:00Z");
  return Number.isNaN(time.valueOf()) ? "Date unavailable" : dayName.format(time);
}
function Icon({ name, size = 21 }: {name: IconName; size?: number}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinejoin="round" strokeLinecap="round"><path d={icons[name]} /></svg>;
}
function Brand() {
  return <div className={s.brand}><Image src="/logo.png" width={52} height={52} alt="Shang Gold logo" priority />
    <div><b>SHANG GOLD</b><span>PRIVATE INVESTOR PORTAL</span></div>
  </div>;
}
function Chart({ points, mode, reconciled }: { points: Point[]; mode: Mode; reconciled: boolean }) {
  const id = useId();
  const [selection, setSelection] = useState("");
  const isProfit = mode === "profit";
  const entries = points.map(p => ({ period: p.period, v: isProfit ? p.profit : p.holdings }));
  const valid = entries.filter((p): p is {period: string; v: number} => p.v !== null);
  if (!valid.length) return <p className={s.empty}>{isProfit ? "No profit credits recorded in this period." : "No history recorded in this period."}</p>;
  const n = entries.length;
  const hi = Math.max(0, ...valid.map(p => p.v));
  const lo = Math.min(0, ...valid.map(p => p.v));
  const x = (i: number) => n === 1 ? 344 : 52 + i * 584 / (n - 1);
  const y = (v: number) => 166 - (v - lo) * 144 / (hi - lo || 1);
  const zero = y(0);
  const series = valid.map(p => [x(entries.findIndex(v => v.period === p.period)), y(p.v)] as const);
  const line = series.map(([px, py], i) => `${i ? "L" : "M"}${px} ${py}`).join(" ");
  const active = valid.find(p => p.period === selection) ?? valid.at(-1)!;
  const activeIndex = entries.findIndex(p => p.period === active.period);
  const aria = isProfit ? "Monthly profit credits" : reconciled ? "Gold balance by month" : "Net gold movement by month";
  const ticks = n <= 4 ? entries.map((_, i) => i) : [0, Math.floor((n - 1) / 3), Math.floor((n - 1) * 2 / 3), n - 1];
  return <div className={s.chart}>
    <div className={s.chartReadout}><div><span>{labelMonth(active.period)}</span><strong>{grams(active.v)}</strong></div>
      <label className={s.pointSelector}>Inspect month <select value={active.period} onChange={e => setSelection(e.target.value)}>{valid.map(p => <option key={p.period} value={p.period}>{labelMonth(p.period)}</option>)}</select></label>
    </div>
    <svg className={s.plot} viewBox="0 0 678 202" role="img" aria-label={aria}>
      <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#DDBA68" stopOpacity=".29" /><stop offset="1" stopColor="#DDBA68" stopOpacity="0" /></linearGradient></defs>
      {(hi === lo ? [0] : [lo, lo + (hi - lo) / 2, hi]).map(v => <g key={v}><line x1="48" x2="645" y1={y(v)} y2={y(v)} stroke="#302b23" strokeDasharray="4 5" /><text x="44" y={y(v) + 4} textAnchor="end">{compact.format(v)}</text></g>)}
      {isProfit ? entries.map((p, i) => {
        if (p.v === null) return null;
        const w = Math.min(32, 430 / n);
        return <rect key={p.period} x={x(i) - w / 2} y={Math.min(zero, y(p.v))} width={w} height={Math.max(2, Math.abs(y(p.v) - zero))} rx="3" fill={i === activeIndex ? "#f0cc7a" : "#806435"} />;
      }) : <>
        {series.length > 1 && <path d={line + ` L${series.at(-1)![0]} ${zero} L${series[0][0]} ${zero} Z`} fill={`url(#${id})`} />}
        <path d={line} stroke="#e9c472" strokeWidth="2.5" strokeLinejoin="round" fill="none" vectorEffect="non-scaling-stroke" />
        <circle cx={x(activeIndex)} cy={y(active.v)} r="5" fill="#f1cc7b" stroke="#181613" strokeWidth="2" />
      </>}
      {ticks.map(i => <text key={i} x={x(i)} y="191" textAnchor={n === 1 ? "middle" : i === 0 ? "start" : i === n - 1 ? "end" : "middle"}>{labelMonth(entries[i].period)}</text>)}
    </svg>
  </div>;
}
const txTitles = { deposit: "Deposit", withdrawal: "Withdrawal", profit: "Profit credit", other: "Other" };
function Ledger({ rows }: {rows: Transaction[]}) {
  if (!rows.length) return <p className={s.empty}>No transactions to display.</p>;
  return <div className={s.ledger} role="list" aria-label="Transaction records">
    {rows.map((row, i) => {
      const category = kind(row.type);
      const g = amount(row.grams);
      const v = amount(row.usd);
      const display = (n: number | null, f: (x: number) => string) => n === null ? "—" :
        category === "other" ? f(n) : (n === 0 ? "" : category === "withdrawal" || n < 0 ? "−" : "+") + f(Math.abs(n));
      return <div className={s.tx} role="listitem" key={row.tx_date + row.type + i}>
        <span className={s.txIcon} data-kind={category}><Icon name={category} size={18} /></span>
        <div><strong>{category === "other" ? row.type || "Other" : txTitles[category]}</strong><span>{labelDate(row.tx_date)}</span></div>
        <div className={s.txAmounts}><strong>{display(g, grams)}</strong><span>{display(v, usd)}</span></div>
      </div>;
    })}
  </div>;
}

export default function DashboardPage() {
  const [account, setAccount] = useState<Investor | null>(null);
  const [balance, setBalance] = useState<Balance | null>(null);
  const [rows, setRows] = useState<Transaction[]>([]);
  const [state, setState] = useState<"initial" | "signedOut" | "ready" | "error">("initial");
  const [dataError, setDataError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [demo, setDemo] = useState(false);
  const [tab, setTab] = useState<Tab>("Overview");
  const [mode, setMode] = useState<Mode>("holdings");
  const [range, setRange] = useState(6);
  const [filter, setFilter] = useState("all");
  const [investorNumber, setInvestorNumber] = useState("");
  const [pin, setPin] = useState("");
  const [formError, setFormError] = useState("");
  const [changingSession, setChangingSession] = useState(false);
  const [synced, setSynced] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const lastAttempt = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);

  const load = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    lastAttempt.current = Date.now();
    const opts = { cache: "no-store" as const, signal: controller.signal };
    setRefreshing(true);
    try {
      const resp = await fetch("/api/dashboard", opts);
      const data = await resp.json();
      if (controller.signal.aborted) return;
      setDemo(data.demo === true);
      if (resp.status === 401) {
        setAccount(null); setBalance(null); setRows([]); setSynced(null); setState("signedOut");
        return;
      }
      if (!resp.ok || !data.investor || !data.balance) throw new Error("Account unavailable");
      setAccount(data.investor); setBalance(data.balance_available === false ? null : data.balance); setState("ready");
      setSynced(new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
      try {
        const ledger = await fetch("/api/transactions", opts);
        const result = await ledger.json();
        if (controller.signal.aborted) return;
        if (ledger.status === 401) {
          setAccount(null); setBalance(null); setRows([]); setSynced(null); setState("signedOut");
          return;
        }
        if (!ledger.ok || !Array.isArray(result.transactions)) throw new Error("History unavailable");
        setRows(result.transactions);
        setDataError(false);
      } catch {
        if (!controller.signal.aborted) { setRows([]); setDataError(true); }
      }
    } catch {
      if (!controller.signal.aborted) setState("error");
    } finally {
      if (!controller.signal.aborted) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => { void load(); }, 0);
    const visible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastAttempt.current > 30_000) void load();
    };
    document.addEventListener("visibilitychange", visible);
    return () => { clearTimeout(timer); request.current?.abort(); document.removeEventListener("visibilitychange", visible); };
  }, [load]);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setChangingSession(true); setFormError("");
    try {
      const res = await fetch("/api/login", {
        method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ investor_number: investorNumber.trim(), pin }),
      });
      if (res.status === 400 || res.status === 401) { setFormError("Invalid investor number or PIN."); return; }
      if (!res.ok || !(await res.json()).success) throw new Error();
      setPin(""); setTab("Overview"); setState("initial"); await load();
    } catch { setFormError("Unable to sign in right now. Please try again."); }
    finally { setChangingSession(false); }
  }

  async function logout() {
    request.current?.abort();
    setChangingSession(true); setFormError("");
    try {
      const res = await fetch("/api/logout", { method: "POST", cache: "no-store" });
      if (!res.ok || !(await res.json()).success) throw new Error();
      setAccount(null); setBalance(null); setRows([]); setSynced(null);
      setInvestorNumber(""); setPin(""); setFilter("all"); setRange(6); setMode("holdings"); setTab("Overview");
      setState("signedOut"); setRefreshing(false);
    } catch { setRefreshing(false); setFormError("Unable to sign out. Please try again."); }
    finally { setChangingSession(false); }
  }

  const open = (next: Tab) => { setTab(next); requestAnimationFrame(() => heading.current?.focus()); };
  if (state !== "ready" || !account) {
    return <div className={`${s.shell} ${s.entry}`}><main className={s.loginCard}>
      <Brand />
      {state === "initial" ? <p role="status" className={s.loginNotice}>Loading your portal…</p>
        : state === "error" ? <div className={s.loginNotice}><h1>Portal unavailable</h1><p>We couldn’t load your account. Please try again.</p><button type="button" className={s.primary} onClick={load} disabled={refreshing}>Retry</button></div>
        : <>
          <div className={s.loginTitle}><span className={s.kicker}><Icon name="lock" size={15} /> INVESTOR ACCESS</span><h1>Welcome back.</h1><p>Sign in to view your gold portfolio.</p></div>
          {demo && <p className={s.demo}>Sample preview only · Investor <b>9001</b> · PIN <b>2468</b>. Do not enter real credentials.</p>}
          <form onSubmit={login} className={s.loginForm}>
            <label>Investor number<input inputMode="numeric" autoComplete="username" required placeholder="Enter investor number" value={investorNumber} onChange={e => setInvestorNumber(e.target.value)} /></label>
            <label>PIN<input type="password" inputMode="numeric" autoComplete="current-password" required placeholder="Enter PIN" value={pin} onChange={e => setPin(e.target.value)} /></label>
            {formError && <p role="alert" className={s.error}>{formError}</p>}
            <button className={s.primary} disabled={changingSession}>{changingSession ? "Signing in…" : "Sign in"} <Icon name="arrow" size={18} /></button>
          </form>
        </>}
      <p className={s.loginFoot}>SHANG GOLD <span>·</span> INVESTOR PORTAL</p>
    </main></div>;
  }

  const month = nowMonth();
  const result = history(rows, month, balance);
  const points = range ? result.points.slice(-range) : result.points;
  const filtered = filter === "all" ? rows : rows.filter(row => kind(row.type) === filter);
  const price = amount(balance?.gold_price_18k_usd);
  const title = tab === "Overview" ? "Portfolio overview" : tab === "Performance" ? "Portfolio performance" : tab === "Activity" ? "Transaction activity" : "Your profile";
  const chartStatus = refreshing ? "Refreshing transaction history…" : dataError ? "Transaction history couldn’t be loaded. Use Refresh to try again." : null;
  return <div className={s.shell}>
    <a className={s.skip} href="#content">Skip to content</a>
    <header className={s.header}><div className={s.headerInner}><Brand /><div className={s.headerAction}>
      <span className={s.accountId}>INVESTOR <strong>#{account.investor_number}</strong></span>
      <button className={s.outline} type="button" onClick={load} aria-label={refreshing ? "Refreshing account" : "Refresh account"} disabled={refreshing || changingSession}><Icon name="refresh" size={18} /><span>{refreshing ? "Refreshing" : "Refresh"}</span></button>
    </div></div></header>
    <main className={s.content} id="content">
      {demo && <p className={s.demo}>DESIGN PREVIEW <span>·</span> Sample data only. Not connected to investor accounts.</p>}
      <div className={s.intro}><div><p className={s.kicker}><span /> {tab === "Overview" ? "INVESTOR DASHBOARD" : "SHANG GOLD PORTFOLIO"}</p>
        <h1 ref={heading} tabIndex={-1}>{title}</h1>
        <p>{tab === "Overview" ? `Welcome, ${account.full_name}.` : tab === "Performance" ? "Review documented gold movements and profit credits over time." : tab === "Activity" ? "Review your recorded deposits, withdrawals and profit credits." : "Manage access to your investor portal."}</p></div>
        {synced && <span className={s.updated} role="status">Last refreshed {synced}</span>}
      </div>

      {tab === "Overview" && <>
        <div className={s.summary}>
          <section className={`${s.panel} ${s.hero}`} aria-label="Gold holdings">
            <div className={s.heroMark}><Icon name="gold" size={37} /></div>
            <p className={s.kicker}>TOTAL GOLD HOLDINGS</p><div className={s.heroValue}>{grams(balance?.total_grams)}</div>
            <div className={s.valuation}><strong>{usd(balance?.total_usd)}</strong><span>Estimated USD value at the quoted 18K price</span></div>
          </section>
          <div className={s.side}>
            <section className={s.panel}><div className={s.metricTop}><span>18K GOLD PRICE</span><Icon name="gold" size={20} /></div><strong>{price === null ? "Unavailable" : dollars.format(price)} {price !== null && <small>/ g</small>}</strong><p>{price === null ? "Quote not available right now" : balance?.price_source ?? "Current reference quote"}</p></section>
            <section className={s.panel}><div className={s.metricTop}><span>MONTHLY PROFIT</span><Icon name="profit" size={20} /></div><strong>{chartStatus ? "Unavailable" : result.monthProfit === null ? "—" : grams(result.monthProfit)}</strong><p>{labelMonth(month)}{!chartStatus && result.monthProfit === null ? " · No credit recorded" : ""}{!chartStatus && result.unknownProfit ? " · Some amounts unavailable" : ""}</p></section>
          </div>
        </div>
        <div className={s.totals}>{([["Deposited", balance?.deposit_grams, "deposit"], ["Withdrawn", balance?.withdrawn_grams, "withdrawal"], ["Total profit", balance?.profit_grams, "profit"]] as const).map(([name, value, icon]) =>
          <section className={s.panel} key={name}><Icon name={icon} size={18} /><div><span>{name}</span><strong>{grams(value)}</strong></div></section>)}
        </div>
      </>}

      {(tab === "Overview" || tab === "Performance") && <div className={tab === "Overview" ? s.dashboardGrid : undefined}>
        <section className={`${s.panel} ${s.section}`}>
          <div className={s.sectionHead}><div><p className={s.kicker}>HISTORICAL RECORDS</p><h2>{mode === "profit" ? "Monthly profit credits" : result.reconciled ? "Gold holdings history" : "Net gold movements"}</h2></div>
            <div className={s.segment} aria-label="Chart metric">{(["holdings", "profit"] as const).map(m => <button type="button" key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{m === "profit" ? "Profits" : "Gold"}</button>)}</div>
          </div>
          <div className={s.chartControls}><span>GOLD GRAMS · MONTHLY</span><div className={s.segment} aria-label="Chart period">{[[3, "3M"], [6, "6M"], [12, "1Y"], [0, "All"]].map(([v, label]) => <button type="button" key={v} aria-pressed={range === v} onClick={() => setRange(Number(v))}>{label}</button>)}</div></div>
          {chartStatus ? <p role="status" className={s.empty}>{chartStatus}</p> : <Chart key={mode} points={points} mode={mode} reconciled={result.reconciled} />}
          <p className={s.caption}>{mode === "profit" ? "Posted profit credits only. A month without a record is not a confirmed zero." : result.reconciled ? "Month-end gold holdings reconstructed from recorded transactions. The current month is partial." : "Recorded signed gold movements, not confirmed historical balances. Only movements with dated gold weights are included."}</p>
        </section>
        {tab === "Overview" && <section className={`${s.panel} ${s.section}`}><div className={s.sectionHead}><div><p className={s.kicker}>LEDGER</p><h2>Recent activity</h2></div></div>
          {chartStatus ? <p role="status" className={s.empty}>{chartStatus}</p> : <Ledger rows={rows.slice(0, 4)} />}
          <button className={s.textButton} type="button" onClick={() => open("Activity")}>View all activity <Icon name="arrow" size={17} /></button>
        </section>}
        {tab === "Performance" && !chartStatus && (result.incomplete || (!result.reconciled && rows.length > 0)) && <p className={s.detailNotice}>The available transaction history does not reconcile with all account totals or contains incomplete entries. Your current balance comes from the account summary, not this chart.</p>}
      </div>}

      {tab === "Activity" && <section className={`${s.panel} ${s.section}`}><div className={s.sectionHead}><div><p className={s.kicker}>ACCOUNT LEDGER</p><h2>All transactions</h2></div><label className={s.pointSelector}>Filter by type
        <select value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All types</option><option value="deposit">Deposits</option><option value="withdrawal">Withdrawals</option><option value="profit">Profit credits</option><option value="other">Other</option></select></label></div>
        {chartStatus ? <p role="status" className={s.empty}>{chartStatus}</p> : <Ledger rows={filtered} />}
        <p className={s.caption}>USD figures appear only when recorded for the transaction.</p>
      </section>}

      {tab === "Profile" && <section className={`${s.panel} ${s.section} ${s.profile}`}><p className={s.kicker}>INVESTOR ACCOUNT</p><h2>Account details</h2><dl><div><dt>Account holder</dt><dd>{account.full_name}</dd></div><div><dt>Investor number</dt><dd>#{account.investor_number}</dd></div></dl>
        {formError && <p className={s.error} role="alert">{formError}</p>}
        <button className={s.outline} type="button" disabled={changingSession} onClick={logout}><Icon name="logout" size={19} />{changingSession ? "Signing out…" : "Sign out"}</button></section>}
      <footer className={s.footer}>SHANG GOLD <span>·</span> PRIVATE INVESTOR PORTAL</footer>
    </main>
    <nav className={s.navigation} aria-label="Portfolio navigation"><div>{tabs.map(t => <button type="button" key={t} aria-current={t === tab ? "page" : undefined} onClick={() => open(t)}><Icon name={t} size={22} /><span>{t}</span></button>)}</div></nav>
  </div>;
}
