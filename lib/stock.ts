import "server-only";
// Takes units out of stock when an order is placed, and puts them back when it is cancelled.
// Every change is written to stock_log, so the admin can see why a number went up or down.
import { db } from "./db"; import { stockOf } from "./packs";
type Line = { id: number; qty: number; pack?: number };
export type Why = "order" | "cancel" | "uncancel" | "edit" | "bulk" | "delete";
export const bottlesBy = (lines: Line[]) => { const m = new Map<number, number>(); for (const l of lines) m.set(l.id, (m.get(l.id) ?? 0) + l.qty * (l.pack ?? 1)); return m; };
const row = (id: number) => db().prepare("select data from items where id=? and type='product'").get(id) as { data: string } | undefined;
const log = (id: number, change: number, after: number, why: Why, ref = "") => db().prepare("insert into stock_log(product,change,after,why,ref) values(?,?,?,?,?)").run(id, change, after, why, ref);
// Sets one product's stock (null = stop counting) and logs the change. Run it inside a transaction with the read that worked out the number.
export function writeStock(id: number, next: number | null, why: Why, ref = "") {
  const r = row(id); if (!r) return; const d = JSON.parse(r.data); const was = stockOf(d); const n = next === null ? null : Math.max(0, Math.floor(next));
  if (was === n) return; db().prepare("update items set data=? where id=?").run(JSON.stringify({ ...d, stock: n }), id);
  if (n !== null) log(id, n - (was ?? 0), n, why, ref);
}
// false: not enough stock for these lines (nothing changed)
export function moveStock(lines: Line[], sign: -1 | 1, why: Why = sign < 0 ? "order" : "cancel", ref = "") {
  const all = [...bottlesBy(lines)].map(([id, n]) => { const r = row(id); return { id, n, s: r ? stockOf(JSON.parse(r.data)) : null }; });
  if (sign < 0 && all.some((x) => x.s !== null && x.s < x.n)) return false;
  for (const x of all) if (x.s !== null) writeStock(x.id, x.s + sign * x.n, why, ref);
  return true;
}
export type LogRow = { id: number; at: string; product: number; change: number; after: number; why: Why; ref: string };
export const stockLog = (limit = 40, product?: number) => db().prepare(`select * from stock_log ${product ? "where product=?" : ""} order by id desc limit ?`).all(...(product ? [product, limit] : [limit])) as LogRow[];
