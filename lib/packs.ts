// Bundle packs: 1 bottle uses the product's own price, bigger packs have a price of their own.
export type Pack = { n: number; price: number };
export const MAX_PACK = 20;
export const STARTER_PACKS: Pack[] = [{ n: 2, price: 1300 }, { n: 3, price: 1999 }];
// Only the bundles of 2 or more bottles, as saved in the product's data.
export function bundles(v: unknown): Pack[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<number>();
  return v.filter((p) => Number.isInteger(p?.n) && p.n > 1 && p.n <= MAX_PACK && typeof p.price === "number" && Number.isFinite(p.price) && p.price >= 0 && !seen.has(p.n) && seen.add(p.n))
    .map((p) => ({ n: p.n, price: p.price })).sort((a, b) => a.n - b.n);
}
// Every choice on the product page. No price yet means no packs either.
export function packsOf(d: { price?: number | null; packs?: unknown }): Pack[] {
  if (d.price === null || d.price === undefined) return [];
  return [{ n: 1, price: d.price }, ...bundles(d.packs)];
}
export const saving = (p: Pack, single: number) => Math.max(0, Math.round((single * p.n - p.price) * 100) / 100);
// The pack with the lowest price per bottle, if it saves anything.
export function bestPack(list: Pack[]) {
  const single = list.find((p) => p.n === 1)?.price; if (single === undefined) return null;
  const b = list.filter((p) => p.n > 1 && saving(p, single) > 0).sort((a, b) => a.price / a.n - b.price / b.n || b.n - a.n)[0];
  return b ?? null;
}
// Stock is counted in bottles. Empty = not counted (always available while "Can be ordered" is on).
export const stockOf = (d: { stock?: unknown } | null | undefined): number | null => { const v = d?.stock; if (v === null || v === undefined || v === "") return null; const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : null; };
export const available = (d: { inStock?: unknown; stock?: unknown } | null | undefined) => !!d?.inStock && (stockOf(d) ?? 1) >= 1;
// Warn when stock is at or below this. Default 10 bottles.
export const lowOf = (d: { lowStock?: unknown } | null | undefined) => { const v = d?.lowStock; const n = Number(v); return v === null || v === undefined || v === "" || !Number.isFinite(n) ? 10 : Math.max(0, n); };
