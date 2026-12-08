import type { MetadataRoute } from "next"; import { items } from "@/lib/content"; import { alternates, base, open, seo, shareUrl, unfinished } from "@/lib/seo";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!seo().index) return []; const root = await base(); const L = open(); const guides = items("guide", "en");
  const paths: [string, number, (number | null | undefined)[]?, string?][] = [["", 1], ["/product", 0.9], ...items("product", "en").map((p): [string, number, number[]] => [`/product/${p.data.slug}`, 0.9, p.data.images]), ["/ingredients", 0.7], ["/about", 0.6], ["/contact", 0.6], ...(guides.length ? [["/guides", 0.7] as [string, number]] : []), ...guides.map((g): [string, number, number[], string] => [`/guides/${g.data.slug}`, 0.7, [g.data.image], g.data.date])];
  const all = paths.flatMap(([p, priority, pics, date]) => L.map((l) => ({ url: `${root}/${l.code}${p}`, priority, ...(date ? { lastModified: date } : {}), alternates: { languages: alternates(root, p) }, images: (pics ?? []).map((i) => shareUrl(root, i)?.split("?")[0]).filter((x): x is string => !!x) })));
  // A policy page is listed only in the languages where its text is finished.
  const pol = L.flatMap((l) => items("policy", l.code).filter((p) => !unfinished(p.t("body"))).map((p) => ({ url: `${root}/${l.code}/policy/${p.data.slug}`, priority: 0.3 })));
  return [...all, ...pol];
}
