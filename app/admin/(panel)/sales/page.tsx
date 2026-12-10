import Link from "next/link"; import { db } from "@/lib/db"; import { requireAdmin } from "@/lib/auth"; import { defaultLang, money } from "@/lib/content"; import { Title, one, type SP } from "@/lib/admin-view"; import { NAMES } from "../orders/names";
// Sales totals for today, this week (Monday to Sunday), this month and this year, in Pakistan time.
// Cancelled orders are left out of every total. Open to every admin, moderators included (they can already see orders).
type Period = "day" | "week" | "month" | "year";
const PERIODS: { k: Period; label: string; before: string; unit: string }[] = [
  { k: "day", label: "Today", before: "Yesterday", unit: "Hour" },
  { k: "week", label: "This week", before: "Last week", unit: "Day" },
  { k: "month", label: "This month", before: "Last month", unit: "Day" },
  { k: "year", label: "This year", before: "Last year", unit: "Month" },
];
const H = 3600_000, D = 24 * H, PK = 5 * H; // Pakistan is UTC+5 all year
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
// All times below are "Pakistan clock" milliseconds: read them with the getUTC… functions.
const pk = (created: string) => new Date(created.replace(" ", "T") + "Z").getTime() + PK;
const utc = (t: number) => new Date(t - PK).toISOString().slice(0, 19).replace("T", " ");
function bounds(k: Period, now: number) {
  const n = new Date(now), y = n.getUTCFullYear(), m = n.getUTCMonth(), today = Date.UTC(y, m, n.getUTCDate());
  if (k === "day") return { from: today, to: today + D, prevFrom: today - D };
  if (k === "week") { const s = today - ((n.getUTCDay() + 6) % 7) * D; return { from: s, to: s + 7 * D, prevFrom: s - 7 * D }; }
  if (k === "month") return { from: Date.UTC(y, m, 1), to: Date.UTC(y, m + 1, 1), prevFrom: Date.UTC(y, m - 1, 1) };
  return { from: Date.UTC(y, 0, 1), to: Date.UTC(y + 1, 0, 1), prevFrom: Date.UTC(y - 1, 0, 1) };
}
// The rows of the breakdown: hours of today, days of the week or month, months of the year.
function buckets(k: Period, from: number, to: number) {
  if (k === "day") return Array.from({ length: 24 }, (_, h) => ({ s: from + h * H, e: from + (h + 1) * H, l: `${h % 12 || 12} ${h < 12 ? "am" : "pm"}` }));
  if (k === "year") { const y = new Date(from).getUTCFullYear(); return MON.map((l, i) => ({ s: Date.UTC(y, i, 1), e: Date.UTC(y, i + 1, 1), l: `${l} ${y}` })); }
  const out: { s: number; e: number; l: string }[] = []; for (let t = from; t < to; t += D) { const d = new Date(t); out.push({ s: t, e: t + D, l: `${WD[d.getUTCDay()]} ${d.getUTCDate()} ${MON[d.getUTCMonth()]}` }); } return out;
}
type O = { t: number; status: string; total: number; payment: string; lines: string };
const sum = (os: O[]) => ({ n: os.length, rev: os.reduce((a, o) => a + (o.total || 0), 0) });
const change = (a: number, b: number) => (!b ? null : Math.round(((a - b) / b) * 100));
export default async function P({ searchParams }: { searchParams: SP }) {
  await requireAdmin(); const sp = await searchParams; const lang = defaultLang().code; const $ = (n: number) => money(n, lang) ?? "-";
  const k: Period = PERIODS.find((p) => p.k === one(sp.period))?.k ?? "day"; const now = Date.now() + PK;
  const all = PERIODS.map((p) => ({ ...p, ...bounds(p.k, now) })); const earliest = Math.min(...all.map((p) => p.prevFrom));
  const rows = (db().prepare("select created, status, total, payment, lines from orders where created >= ?").all(utc(earliest)) as { created: string; status: string; total: number | null; payment: string; lines: string }[])
    .map((o): O => ({ t: pk(o.created), status: o.status, total: o.total ?? 0, payment: o.payment, lines: o.lines }));
  const inRange = (a: number, b: number, cancelled = false) => rows.filter((o) => o.t >= a && o.t < b && (o.status === "cancelled") === cancelled);
  const tiles = all.map((p) => ({ ...p, cur: sum(inRange(p.from, Math.min(p.to, now + 1))), prev: sum(inRange(p.prevFrom, p.from)) }));
  const sel = tiles.find((p) => p.k === k)!; const list = inRange(sel.from, sel.to); const cancelled = sum(inRange(sel.from, sel.to, true));
  const bs = buckets(k, sel.from, sel.to).map((b) => ({ ...b, ...sum(list.filter((o) => o.t >= b.s && o.t < b.e)), future: b.s > now })); const max = Math.max(1, ...bs.map((b) => b.rev));
  const prods = new Map<string, { qty: number; rev: number }>(); for (const o of list) { let ls: { name?: string; size?: string; pack?: number; price?: number; qty?: number }[] = []; try { ls = JSON.parse(o.lines); } catch {}
    for (const l of ls) { const name = `${l.name ?? "Product"}${l.size ? ` ${l.size}` : ""}${(l.pack ?? 1) > 1 ? ` (pack of ${l.pack})` : ""}`; const x = prods.get(name) ?? { qty: 0, rev: 0 }; x.qty += l.qty ?? 0; x.rev += (l.price ?? 0) * (l.qty ?? 0); prods.set(name, x); } }
  const top = [...prods.entries()].sort((a, b) => b[1].rev - a[1].rev || b[1].qty - a[1].qty);
  const group = (f: (o: O) => string) => { const m = new Map<string, { n: number; rev: number }>(); for (const o of list) { const g = f(o) || "Not given"; const x = m.get(g) ?? { n: 0, rev: 0 }; x.n++; x.rev += o.total; m.set(g, x); } return [...m.entries()].sort((a, b) => b[1].rev - a[1].rev); };
  const byPay = group((o) => o.payment), byStatus = group((o) => NAMES[o.status] ?? o.status);
  const delivered = sum(list.filter((o) => o.status === "delivered"));
  const fmtRange = k === "day" ? new Date(sel.from).toUTCString().slice(0, 16) : k === "year" ? String(new Date(sel.from).getUTCFullYear()) : `${bs[0].l} to ${bs[bs.length - 1].l}`;
  return <><Title help="How much you have sold today, this week, this month and this year. Totals are the full order amount the customer pays (products plus delivery). Cancelled orders are not counted. Times are Pakistan time and weeks start on Monday.">Sales</Title>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">{tiles.map((p) => { const c = change(p.cur.rev, p.prev.rev);
      return <Link key={p.k} href={`/admin/sales?period=${p.k}`} aria-current={p.k === k ? "page" : undefined} className={`card p-4 flex flex-col gap-1 hover:border-light-primary ${p.k === k ? "ring-2 ring-light-primary" : ""}`}>
        <span className="lbl">{p.label}</span><b className="font-headline text-headline-lg leading-tight">{$(p.cur.rev)}</b>
        <span className="text-body-sm">{p.cur.n} order{p.cur.n === 1 ? "" : "s"}</span>
        <span className="text-body-sm text-light-on-surface-variant">{p.before}: {$(p.prev.rev)} ({p.prev.n}){c !== null && <> · <span className={c >= 0 ? "text-light-primary" : "text-light-error"}>{c >= 0 ? "up" : "down"} {Math.abs(c)}%</span></>}</span>
      </Link>; })}</div>
    <section className="card p-5 mb-6"><div className="flex flex-wrap items-baseline justify-between gap-2 mb-4"><h2 className="font-headline text-headline-sm">{sel.label}: {fmtRange}</h2>
      <span className="text-body-sm text-light-on-surface-variant">{sel.cur.n ? `Average order ${$(Math.round(sel.cur.rev / sel.cur.n))}` : "No orders yet"}{delivered.n ? ` · Delivered so far: ${$(delivered.rev)} (${delivered.n})` : ""}{cancelled.n ? ` · Cancelled, not counted: ${cancelled.n} order${cancelled.n === 1 ? "" : "s"} (${$(cancelled.rev)})` : ""}</span></div>
      <div className="overflow-x-auto"><table className="w-full text-body-sm"><thead><tr className="text-start"><th className="text-start py-1 pe-3">{sel.unit}</th><th className="text-end py-1 px-3">Orders</th><th className="text-end py-1 px-3">Sales</th><th className="w-1/2"></th></tr></thead>
        <tbody>{bs.map((b) => <tr key={b.s} className={`border-t border-light-outline-variant ${b.future ? "opacity-40" : ""}`}><td className="py-1 pe-3 whitespace-nowrap">{b.l}</td><td className="text-end py-1 px-3">{b.future ? "" : b.n}</td><td className="text-end py-1 px-3 whitespace-nowrap">{b.future ? "" : $(b.rev)}</td>
          <td className="py-1"><div className="h-3 rounded-full bg-light-surface-container overflow-hidden"><div className="h-full bg-light-primary" style={{ width: `${(b.rev / max) * 100}%` }} /></div></td></tr>)}</tbody>
        <tfoot><tr className="border-t-2 border-light-outline-variant font-semibold"><td className="py-1 pe-3">Total</td><td className="text-end py-1 px-3">{sel.cur.n}</td><td className="text-end py-1 px-3 whitespace-nowrap">{$(sel.cur.rev)}</td><td /></tr></tfoot></table></div></section>
    <div className="grid lg:grid-cols-3 gap-6 mb-6">
      <section className="card p-5"><h2 className="font-headline text-headline-sm mb-3">Products sold</h2>{top.length ? <table className="w-full text-body-sm"><thead><tr><th className="text-start py-1">Product</th><th className="text-end py-1 px-2">Qty</th><th className="text-end py-1">Sales</th></tr></thead><tbody>{top.map(([n, x]) => <tr key={n} className="border-t border-light-outline-variant"><td className="py-1">{n}</td><td className="text-end py-1 px-2">{x.qty}</td><td className="text-end py-1 whitespace-nowrap">{$(x.rev)}</td></tr>)}</tbody></table> : <p className="text-body-sm">Nothing sold yet in this period.</p>}<p className="text-body-sm mt-2 text-light-on-surface-variant">Product prices only, before delivery charges and discounts.</p></section>
      <section className="card p-5"><h2 className="font-headline text-headline-sm mb-3">By payment method</h2>{byPay.length ? <table className="w-full text-body-sm"><tbody>{byPay.map(([n, x]) => <tr key={n} className="border-t border-light-outline-variant"><td className="py-1">{n}</td><td className="text-end py-1 px-2">{x.n}</td><td className="text-end py-1 whitespace-nowrap">{$(x.rev)}</td></tr>)}</tbody></table> : <p className="text-body-sm">No orders yet.</p>}</section>
      <section className="card p-5"><h2 className="font-headline text-headline-sm mb-3">By order status</h2>{byStatus.length ? <table className="w-full text-body-sm"><tbody>{byStatus.map(([n, x]) => <tr key={n} className="border-t border-light-outline-variant"><td className="py-1">{n}</td><td className="text-end py-1 px-2">{x.n}</td><td className="text-end py-1 whitespace-nowrap">{$(x.rev)}</td></tr>)}</tbody></table> : <p className="text-body-sm">No orders yet.</p>}<p className="text-body-sm mt-2"><Link href="/admin/orders" className="underline">Go to orders</Link></p></section>
    </div></>;
}
