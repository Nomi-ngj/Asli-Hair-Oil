import "server-only"; import Link from "next/link";
import { languages, defaultLang, media, rawTexts, text, items } from "./content"; import { ITEM_TYPES, PAGES, type Field } from "./schema"; import { ImagePick, ImagesPick } from "@/components/admin";
export type SP = Promise<Record<string, string | string[] | undefined>>;
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
export function Note({ sp }: { sp: Record<string, string | string[] | undefined> }) { const ok = one(sp.ok), err = one(sp.error); return ok || err ? <p role="status" className={`card p-3 mb-4 ${err ? "text-light-error border-light-error" : "border-light-tertiary"}`}>{err ?? ok}</p> : null; }
export function Title({ children, help, right }: { children: React.ReactNode; help?: string; right?: React.ReactNode }) { return <div className="flex flex-wrap justify-between items-end gap-4 mb-6"><div><h1 className="d2">{children}</h1>{help && <p className="text-light-on-surface-variant">{help}</p>}</div>{right}</div>; }
export const pickLang = (v: string | string[] | undefined) => languages().find((l) => l.code === one(v))?.code ?? defaultLang().code;
export function LangTabs({ lang, href }: { lang: string; href: string }) { return <div className="flex flex-wrap gap-2 mb-4">{languages().map((l) => <Link key={l.code} href={`${href}${href.includes("?") ? "&" : "?"}lang=${l.code}`} aria-current={l.code === lang ? "page" : undefined} className={`px-4 py-2 rounded-sm border border-light-outline-variant ${l.code === lang ? "bg-light-primary text-light-on-primary" : "bg-light-surface-container-low"}`}>{l.name}</Link>)}</div>; }
export const mediaList = () => media().map((m) => ({ id: m.id, label: m.label, src: `/media/${m.file}?v=${m.rev}` }));
export function Input({ f, lang, tkey, value, def = "", optional }: { f: Field; lang: string; tkey: string; value?: any; def?: string; optional?: boolean }) {
  const base = lang === defaultLang().code; const L = languages().find((l) => l.code === lang)!; const v = f.i18n ? (base ? (tkey ? text(tkey, lang, def) : "") : (tkey && rawTexts(lang).get(tkey)) || "") : value ?? ""; const hint = f.i18n && !base && tkey ? text(tkey, defaultLang().code, def) : "";
  if (f.kind === "bool") return <label className="flex items-center gap-3 lbl"><input type="checkbox" name={f.name} defaultChecked={!!value} className="w-5 h-5 accent-light-primary" />{f.label}</label>;
  if (f.kind === "image" || f.kind === "images") return <div><div className="lbl mb-1">{f.label}</div>{f.kind === "image" ? <ImagePick name={f.name} value={Number(value) || null} media={mediaList()} optional={optional} /> : <ImagesPick name={f.name} value={value ?? []} media={mediaList()} />}</div>;
  const p = { name: f.name, defaultValue: v, className: "field", dir: f.i18n ? L.dir : undefined, lang: f.i18n ? lang : undefined };
  return <label className="flex flex-col gap-1"><span className="lbl">{f.label}</span>{f.kind === "textarea" ? <textarea {...p} rows={4} /> : f.kind === "select" ? <select {...p}>{(f.name === "category" ? items("category", lang, true).map((c) => [String(c.id), c.t("name")] as [string, string]) : f.options ?? []).map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select> : <input {...p} type={f.kind === "number" ? "number" : "text"} step={f.kind === "number" ? "0.01" : undefined} min={f.kind === "number" ? 0 : undefined} />}{f.help && <span className="text-body-sm">{f.help}</span>}{hint && <span className="text-body-sm text-light-on-surface-variant">{defaultLang().name}: {hint}</span>}</label>;
}
// Every piece of text on the site, grouped, for the translations page.
export function allTexts() {
  const d = defaultLang().code; const out: { group: string; label: string; key: string; base: string }[] = [];
  for (const [p, P] of Object.entries(PAGES)) for (const f of P.fields) if (f.i18n) out.push({ group: P.label, label: f.label, key: `page.${p}.${f.name}`, base: text(`page.${p}.${f.name}`, d, f.def) });
  for (const [t, T] of Object.entries(ITEM_TYPES)) for (const i of items(t, d, true)) for (const f of T.fields) if (f.i18n && i.t(f.name)) out.push({ group: T.plural, label: `${i.t(T.title)}: ${f.label}`, key: `item.${i.id}.${f.name}`, base: i.t(f.name) });
  for (const m of media()) out.push({ group: "Picture descriptions", label: m.label, key: `media.${m.id}.alt`, base: text(`media.${m.id}.alt`, d, m.label) });
  return out.filter((x) => x.base);
}
export function progress(lang: string) { const all = allTexts(); const r = rawTexts(lang); return { total: all.length, done: lang === defaultLang().code ? all.length : all.filter((x) => r.get(x.key)).length }; }
