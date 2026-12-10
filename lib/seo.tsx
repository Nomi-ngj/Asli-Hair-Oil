import "server-only"; import type { Metadata } from "next"; import { headers } from "next/headers";
import { defaultLang, img, languages, media, pageImg, pageText, settings } from "./content"; import { PAGES } from "./schema";
export type Seo = { url: string; google: string; bing: string; index: boolean };
export const seo = (): Seo => { const d = { url: "", google: "", bing: "", index: true }; try { return { ...d, ...JSON.parse(settings().seo ?? "{}") }; } catch { return d; } };
// The address saved in admin wins. Until there is one, the address the visitor used is taken.
export async function base() { const s = seo().url; if (s) return s; const h = await headers(); const host = h.get("host") ?? "localhost:3000"; return `${/^(localhost|127\.|\[::1\])/.test(host) ? "http" : "https"}://${host}`; }
export const open = () => languages().filter((l) => l.enabled);
export const alternates = (root: string, path: string) => ({ ...Object.fromEntries(open().map((l) => [l.code, `${root}/${l.code}${path}`])), "x-default": `${root}/${defaultLang().code}${path}` });
const OG: Record<string, string> = { en: "en_PK", ur: "ur_PK" };
const cut = (s: string, n = 160) => { const x = s.replace(/\s+/g, " ").trim(); return x.length <= n ? x : x.slice(0, n - 1).replace(/\s+\S*$/, "") + "…"; };
export const shareUrl = (root: string, id: number | null | undefined) => { const m = media().find((x) => x.id === Number(id)); return m ? `${root}/share/${m.id}?v=${m.rev}` : undefined; };
type M = { lang: string; path: string; title: string; desc?: string; keys?: string; image?: number | null; type?: "website" | "article"; date?: string; hide?: boolean };
export async function meta({ lang, path, title, desc, keys, image, type = "website", date, hide }: M): Promise<Metadata> {
  const root = await base(), s = seo(), on = open().some((l) => l.code === lang), url = `${root}/${lang}${path}`, brand = pageText("site", lang).brand; const d = desc ? cut(desc) : undefined;
  const share = shareUrl(root, image ?? pageImgId("home", "heroImage")); const pic = share ? [{ url: share, width: 1200, height: 630, alt: img(image ?? pageImgId("home", "heroImage"), lang)?.alt ?? title }] : undefined; const robots = hide || !on || !s.index ? { index: false, follow: !hide || on } : { index: true, follow: true, "max-image-preview": "large" as const, "max-snippet": -1 };
  return { metadataBase: new URL(root), title, description: d, keywords: keys || undefined, applicationName: brand, robots, alternates: hide ? undefined : { canonical: url, languages: alternates(root, path) },
    openGraph: { type, url, title, description: d, siteName: brand, locale: OG[lang] ?? lang, alternateLocale: open().filter((l) => l.code !== lang).map((l) => OG[l.code] ?? l.code), images: pic, ...(type === "article" && date ? { publishedTime: date } : {}) },
    twitter: { card: "summary_large_image", title, description: d, images: share ? [share] : undefined }, verification: { google: s.google || undefined, other: s.bing ? { "msvalidate.01": s.bing } : undefined } };
}
export function pageImgId(page: string, name: string) { const f = PAGES[page].fields.find((x) => x.name === name); return Number(settings()[`page.${page}.${name}`] ?? media().find((m) => m.key === f?.def)?.id) || null; }
export async function pageMeta(page: string, lang: string, path: string, hide = false) { const t = pageText(page, lang); return meta({ lang, path, title: t.seo, desc: t.seoDesc, keys: t.seoKeys, image: pageImgId(page, "shareImage"), hide }); }
export function Json({ data }: { data: object }) { return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }} />; }
export const crumbs = (root: string, lang: string, list: [string, string][]) => ({ "@type": "BreadcrumbList", itemListElement: list.map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${root}/${lang}${p}` })) });
// Unfinished texts start with a square bracket. They are kept away from search engines.
export const unfinished = (s: string) => !s || /^\s*\[/.test(s);
export const faqData = (list: { q: string; a: string }[]) => ({ "@type": "FAQPage", mainEntity: list.filter((f) => !unfinished(f.a)).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
// The browser-tab icon and Google logo: the logo chosen under Header and footer in admin, or the built-in leaf icon.
// ?v= changes when the logo is replaced, so browsers fetch the new one.
export function logoUrl() { const m = media().find((x) => x.id === Number(settings()["page.site.logo"])); return `/share/logo${m ? `?v=${m.id}-${m.rev}` : ""}`; }
// Every leaf mark on the site (header, footer, page tops, admin) has the class "leaf". When a logo is chosen under
// Header and footer, this CSS shows that logo in their place, so the logo is changed in one spot only.
export function logoCss() { const m = media().find((x) => x.id === Number(settings()["page.site.logo"])); return m ? `svg.leaf{background:url("/share/logo?v=${m.id}-${m.rev}") center/contain no-repeat}svg.leaf>*{display:none}` : ""; }
