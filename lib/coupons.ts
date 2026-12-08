import "server-only";
// Discount codes, made in admin under Lists, Discount codes. The discount is taken off the products, not the delivery.
import { db } from "./db"; import { items } from "./content"; import { digits } from "./orders";
import { norm, type Rule, type CodeError } from "./discount";
export { norm, discountOf, type Rule, type CodeError } from "./discount";
const num = (v: unknown) => { const n = Number(v); return v === "" || v === null || v === undefined || !Number.isFinite(n) ? null : n; };
// Pakistan date, like 2026-12-31
const today = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
export function findCode(codeIn: string, phone?: string): { rule?: Rule; error?: CodeError } {
  const code = norm(codeIn); if (!code) return { error: "bad" };
  const c = items("coupon", "en").find((x) => norm(String(x.data.code ?? "")) === code); if (!c || c.data.active === false) return { error: "bad" };
  const d = c.data, amount = num(d.amount); if (amount === null || amount <= 0) return { error: "bad" };
  if (d.starts && String(d.starts) > today()) return { error: "bad" };
  if (d.expires && String(d.expires) < today()) return { error: "expired" };
  const used = (db().prepare("select count(*) n from orders where code=? and status!='cancelled'").get(code) as { n: number }).n; const max = num(d.maxUses);
  if (max !== null && max > 0 && used >= max) return { error: "used" };
  if (d.firstOrder && phone) { const p = digits(phone); const old = (db().prepare("select customer from orders where status!='cancelled'").all() as { customer: string }[]).some((o) => digits(String(JSON.parse(o.customer).phone ?? "")) === p); if (old) return { error: "first" }; }
  return { rule: { code, kind: d.kind === "fixed" ? "fixed" : "percent", amount, min: num(d.minOrder) } };
}
