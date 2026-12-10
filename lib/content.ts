import "server-only";
import { cache } from "react";
import { db } from "./db";
import { PAGES } from "./schema"; import { available, bestPack, packsOf } from "./packs";
export type Lang = { code: string; name: string; dir: "ltr" | "rtl"; enabled: number; is_default: number; heading: string | null; body: string | null; sort: number };
export type Media = { id: number; key: string | null; label: string; file: string; default_file: string | null; placeholder: number; note: string; rev: number };
export const languages = cache(() => db().prepare("select * from languages order by sort, code").all() as Lang[]);
export const defaultLang = () => languages().find((l) => l.is_default)!;
const texts = cache((lang: string) => new Map((db().prepare("select key,value from texts where lang=?").all(lang) as { key: string; value: string }[]).map((r) => [r.key, r.value])));
export const rawTexts = texts;
export const settings = cache(() => Object.fromEntries((db().prepare("select key,value from settings").all() as { key: string; value: string }[]).map((r) => [r.key, r.value])));
export const media = cache(() => db().prepare("select * from media order by id").all() as Media[]);
export function text(key: string, lang: string, def = "") {
  // an empty text in the default language means "left empty on purpose"
  return texts(lang).get(key) || (texts(defaultLang().code).get(key) ?? texts("en").get(key) ?? def);
}
export function img(id: number | null | undefined, lang: string) {
  const m = media().find((x) => x.id === Number(id));
  return m ? { src: `/media/${m.file}?v=${m.rev}`, alt: text(`media.${m.id}.alt`, lang, m.label) } : null;
}
export type Img = ReturnType<typeof img>;
// {size} in any text shows the featured product's size (the first featured one in stock), so the bottle size is written in one place only.
// A product's size: the size chosen from the Sizes list in admin, or its own size text from before that list existed.
export const UNITS = { ml: ["unitMl", 1], l: ["unitL", 1000], g: ["unitG", null], kg: ["unitKg", null], oz: ["unitOz", 29.5735], pcs: ["unitPcs", null] } as const;
const unitOf = (d: Record<string, any> | undefined) => (d && Object.hasOwn(UNITS, d.unit) ? d.unit : "ml") as keyof typeof UNITS;
// "500ml", "1 L": the amount with the unit's word in this language (Buttons, menus and messages in admin).
export function sizeLabel(d: Record<string, any> | undefined, lang: string) { const n = Number(d?.amount); if (!d || !Number.isFinite(n) || n <= 0) return ""; return (pageText("ui", lang)[UNITS[unitOf(d)][0]] || "{n}").replace("{n}", n.toLocaleString("en-US", { maximumFractionDigits: 2 })); }
// The size in millilitres, for the shop's size filter. null for grams, kilograms and pieces.
export function sizeMl(d: Record<string, any> | undefined) { const n = Number(d?.amount), f = UNITS[unitOf(d)][1]; return d && f && Number.isFinite(n) && n > 0 ? Math.round(n * f) : null; }
const sizes = cache(() => new Map((db().prepare("select id,data from items where type='size'").all() as { id: number; data: string }[]).map((r) => [r.id, JSON.parse(r.data) as Record<string, any>])));
export const sizeData = (id: unknown) => sizes().get(Number(id));
export const sizeOf = (id: number, d: Record<string, any> | null | undefined, lang: string) => d?.sizeId && sizeData(d.sizeId) ? sizeLabel(sizeData(d.sizeId), lang) : text(`item.${id}.size`, lang);
const mainSize = cache((lang: string) => { const ps = (db().prepare("select id,data from items where type='product' and published=1 order by sort,id").all() as { id: number; data: string }[]); const p = ps.find((x) => { const d = JSON.parse(x.data); return d.featured && available(d); }) ?? ps.find((x) => JSON.parse(x.data).featured) ?? ps[0]; return p ? sizeOf(p.id, JSON.parse(p.data), lang) : ""; });
// {price} works the same way.
const mainPrice = cache((lang: string) => { const ps = (db().prepare("select data from items where type='product' and published=1 order by sort,id").all() as { data: string }[]).map((x) => JSON.parse(x.data)); return priceText((ps.find((x) => x.featured && available(x)) ?? ps.find((x) => x.featured) ?? ps[0])?.price, lang); });
const priceText = (n: number | null | undefined, lang: string) => money(n, lang) ?? text("page.ui.tbd", lang, "To be confirmed");
const fill = (s: string, lang: string, size?: string, price?: string) => { if (s.includes("{size}")) s = s.replaceAll("{size}", size ?? mainSize(lang)); return s.includes("{price}") ? s.replaceAll("{price}", price ?? mainPrice(lang)) : s; };
export function pageText(page: string, lang: string) {
  const out: Record<string, string> = {};
  for (const f of PAGES[page].fields) if (f.kind !== "image") out[f.name] = f.i18n ? fill(text(`page.${page}.${f.name}`, lang, f.def), lang) : settings()[`page.${page}.${f.name}`] ?? f.def;
  return out;
}
export function pageImg(page: string, name: string, lang: string) {
  const f = PAGES[page].fields.find((x) => x.name === name)!;
  const id = settings()[`page.${page}.${name}`] ?? media().find((m) => m.key === f.def)?.id;
  return img(Number(id), lang);
}
export type Item = { id: number; type: string; sort: number; published: number; data: Record<string, any>; t: (f: string) => string };
export function items(type: string, lang: string, all = false, size?: string, price?: string): Item[] {
  return (db().prepare(`select * from items where type=? ${all ? "" : "and published=1"} order by sort,id`).all(type) as any[]).map((r) => ({ ...r, data: JSON.parse(r.data), t: (f: string) => { const s = type === "size" && f === "name" ? sizeLabel(JSON.parse(r.data), lang) : type === "product" && f === "size" ? sizeOf(r.id, JSON.parse(r.data), lang) : text(`item.${r.id}.${f}`, lang); return all ? s : fill(s, lang, type === "product" ? (f === "size" ? "" : sizeOf(r.id, JSON.parse(r.data), lang)) : size, type === "product" ? priceText(JSON.parse(r.data).price, lang) : price); } }));
}
// Hidden products ticked "Show as Coming soon": shown as cards with a badge, never sold.
export function comingSoon(lang: string): Item[] {
  return items("product", lang, true).filter((p) => !p.published && p.data.comingSoon).map((p) => ({ ...p, t: (f: string) => f === "size" ? p.t(f) : fill(p.t(f), lang, sizeOf(p.id, p.data, lang), priceText(p.data.price, lang)) }));
}
// "Bundle and save: 3 bottles for Rs 1,999", or null when the product has no pack that saves money.
export function bundleLine(d: Record<string, any>, lang: string) {
  const b = bestPack(packsOf(d)); return b ? text("page.ui.bundleLine", lang, "Bundle and save: {n} bottles for {amount}").replace("{n}", String(b.n)).replace("{amount}", money(b.price, lang)!) : null;
}
export function money(n: number | null | undefined, lang: string) {
  if (n === null || n === undefined) return null;
  return `${settings()["page.cart.currency"] ?? "Rs"} ${n.toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
}
