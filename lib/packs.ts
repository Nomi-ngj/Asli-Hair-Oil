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
// How much less a pack costs than the same bottles one by one, in whole percent, rounded down so it never promises too much (0 = nothing off).
export const percentOff = (p: Pack, single: number) => (p.n > 1 && single > 0 ? Math.max(0, Math.floor((1 - p.price / (single * p.n)) * 100 + 1e-9)) : 0);
// Single bottles are charged at the pack prices: the cheapest mix of packs and single bottles that makes exactly this many bottles.
// 2 bottles = one 2-pack, 5 = a 3-pack and a 2-pack. packs: from packsOf, so it includes the single bottle. qty: how many of that pack.
export function packMix(bottles: number, packs: Pack[]): (Pack & { qty: number })[] {
  const list = [...packs].sort((a, b) => b.n - a.n); const best: { cost: number; last: Pack | null }[] = [{ cost: 0, last: null }];
  for (let i = 1; i <= bottles; i++) { let b: { cost: number; last: Pack | null } = { cost: Infinity, last: null }; for (const p of list) if (p.n <= i && best[i - p.n].cost + p.price < b.cost - 1e-6) b = { cost: best[i - p.n].cost + p.price, last: p }; best.push(b); }
  const out: (Pack & { qty: number })[] = []; let left = bottles;
  while (left > 0) { const p = best[left].last; if (!p) return []; const o = out.find((x) => x.n === p.n); if (o) o.qty++; else out.push({ ...p, qty: 1 }); left -= p.n; }
  return out.sort((a, b) => b.n - a.n);
}
// What this many of one choice costs. Used by the pages and the server, so the bag and the order always agree.
export const costOf = (pack: number, qty: number, price: number, packs: Pack[]) => (pack === 1 && packs.length ? packMix(qty, packs).reduce((a, p) => a + p.price * p.qty, 0) : price * qty);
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
