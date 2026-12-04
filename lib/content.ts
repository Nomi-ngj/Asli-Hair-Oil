import "server-only";
import { cache } from "react";
import { db } from "./db";
import { PAGES } from "./schema";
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
// {size} in any text shows the featured product's size, so the bottle size is written in one place only.
const mainSize = cache((lang: string) => { const ps = (db().prepare("select id,data from items where type='product' and published=1 order by sort,id").all() as { id: number; data: string }[]); const p = ps.find((x) => JSON.parse(x.data).featured) ?? ps[0]; return p ? text(`item.${p.id}.size`, lang) : ""; });
// {price} works the same way.
const mainPrice = cache((lang: string) => { const ps = (db().prepare("select data from items where type='product' and published=1 order by sort,id").all() as { data: string }[]).map((x) => JSON.parse(x.data)); return priceText((ps.find((x) => x.featured) ?? ps[0])?.price, lang); });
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
  return (db().prepare(`select * from items where type=? ${all ? "" : "and published=1"} order by sort,id`).all(type) as any[]).map((r) => ({ ...r, data: JSON.parse(r.data), t: (f: string) => { const s = text(`item.${r.id}.${f}`, lang); return all ? s : fill(s, lang, type === "product" ? (f === "size" ? "" : text(`item.${r.id}.size`, lang)) : size, type === "product" ? priceText(JSON.parse(r.data).price, lang) : price); } }));
}
export function money(n: number | null | undefined, lang: string) {
  if (n === null || n === undefined) return null;
  return `${settings()["page.cart.currency"] ?? "Rs"} ${n.toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
}
