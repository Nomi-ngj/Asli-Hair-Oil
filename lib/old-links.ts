import "server-only";
import { items } from "./content";
// A product keeps the web address names it had before (data.oldSlugs), so links in ads, messages and Google still open it.
export const oldSlugs = (d: Record<string, unknown>): string[] => (Array.isArray(d.oldSlugs) ? d.oldSlugs.map(String) : []);
// The list to save when a product's name in the address changes. The name in use now is never in it, so no link can go in circles.
export const keepSlug = (d: Record<string, unknown>, was: unknown) => [...new Set([...oldSlugs(d), ...(was ? [String(was)] : [])])].filter((s) => s !== d.slug);
// Where an old product link leads now, with everything after the "?" kept (ads add their tracking there). null when no product had that name.
export function movedTo(lang: string, slug: string, query: Record<string, string | string[] | undefined>) {
  const p = items("product", lang).find((x) => oldSlugs(x.data).includes(slug)); if (!p) return null;
  const q = new URLSearchParams(Object.entries(query).flatMap(([k, v]) => (Array.isArray(v) ? v : [v ?? ""]).map((x) => [k, x])));
  return `/${lang}/product/${p.data.slug}${q.size ? `?${q}` : ""}`;
}
