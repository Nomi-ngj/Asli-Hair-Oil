"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link"; import Image from "next/image"; import { usePathname, useRouter } from "next/navigation";
import { Check, Menu, Minus, Plus, Search, ShoppingBag, Trash2, X } from "lucide-react";
import { Hero } from "./ui"; import { placeOrder } from "@/app/[lang]/actions";
export type UI = Record<string, string>;
type Line = { id: number; qty: number };
type Ctx = { lines: Line[]; ready: boolean; set: (id: number, qty: number) => void; add: (id: number, qty: number) => void; clear: () => void; ui: UI; lang: string; count: number };
const C = createContext<Ctx>(null!);
export const useSite = () => useContext(C);
const KEY = "asli-cart";
const clean = (v: unknown): Line[] => Array.isArray(v) ? v.filter((l) => Number.isInteger(l?.id) && Number.isInteger(l?.qty) && l.qty > 0).map((l) => ({ id: l.id, qty: Math.min(l.qty, 99) })) : [];
const read = () => { try { return clean(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch { return []; } };
export function Site({ children, ui, lang }: { children: ReactNode; ui: UI; lang: string }) {
  const [lines, setLines] = useState<Line[]>([]); const [ready, setReady] = useState(false);
  useEffect(() => { setLines(read()); setReady(true); const f = (e: StorageEvent) => e.key === KEY && setLines(read()); addEventListener("storage", f); return () => removeEventListener("storage", f); }, []);
  const save = (n: Line[]) => { n = clean(n); setLines(n); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {} };
  const set = (id: number, qty: number) => { const l = read(); save(l.some((x) => x.id === id) ? l.map((x) => x.id === id ? { id, qty } : x) : [...l, { id, qty }]); };
  const add = (id: number, qty: number) => set(id, (read().find((l) => l.id === id)?.qty ?? 0) + qty);
  return <C.Provider value={{ lines, ready, set, add, clear: () => save([]), ui, lang, count: lines.reduce((a, l) => a + l.qty, 0) }}>{children}</C.Provider>;
}
export function Qty({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const { ui } = useSite(); const b = "w-10 h-10 flex items-center justify-center hover:bg-light-surface-container transition-colors";
  return <div className="inline-flex items-center border border-light-outline-variant bg-light-surface rounded-sm text-light-on-surface">
    <button type="button" aria-label={ui.less} className={b} onClick={() => onChange(Math.max(1, value - 1))}><Minus size={16} /></button>
    <span className="w-10 text-center font-mono text-mono-sm tabular-nums" aria-live="polite">{value}</span>
    <button type="button" aria-label={ui.more} className={b} onClick={() => onChange(Math.min(99, value + 1))}><Plus size={16} /></button></div>;
}
export function AddButton({ id, className, disabled, light }: { id: number; className: string; disabled?: boolean; light?: boolean }) {
  const { add, ui } = useSite(); const [ok, setOk] = useState(false);
  return <div className="flex flex-wrap items-center gap-gutter-md"><button type="button" disabled={disabled} className={className} onClick={() => { add(id, 1); setOk(true); }}><ShoppingBag size={18} />{disabled ? ui.outOfStock : ui.addToCart}</button><span role="status" className={`font-body text-body-sm ${light ? "text-light-tertiary" : "text-light-secondary"}`}>{ok ? ui.added : ""}</span></div>;
}
export function BuyBox({ id, inStock }: { id: number; inStock: boolean }) {
  const { add, ui, lang } = useSite(); const router = useRouter(); const [q, setQ] = useState(1); const [ok, setOk] = useState(false);
  return <div className="card p-gutter-lg flex flex-col gap-gutter-md text-light-on-surface">
    <div className="flex items-center justify-between"><span className="lbl uppercase tracking-wider">{ui.quantity}</span><Qty value={q} onChange={setQ} /></div>
    <button type="button" disabled={!inStock} className="btn-buy w-full py-4" onClick={() => { add(id, q); setOk(true); }}><ShoppingBag size={18} />{inStock ? ui.addToCart : ui.outOfStock}</button>
    <button type="button" disabled={!inStock} className="btn2 w-full" onClick={() => { add(id, q); router.push(`/${lang}/cart#checkout`); }}>{ui.buyNow}</button>
    <span role="status" className="font-body text-body-sm text-light-tertiary text-center empty:hidden">{ok ? ui.added : ""}</span></div>;
}
export function Gallery({ images, size }: { images: { src: string; alt: string }[]; size: string }) {
  const { ui } = useSite(); const [n, setN] = useState(0); const cur = images[n] ?? images[0]; if (!cur) return null;
  return <div className="flex flex-col gap-gutter-md">
    <figure className="card p-gutter-md flex flex-col gap-gutter-sm"><div className="relative w-full aspect-square overflow-hidden rounded-sm bg-light-surface-container"><Image src={cur.src} alt={cur.alt} fill priority sizes="(min-width:1024px) 58vw, 100vw" className="object-cover" /></div>
      <figcaption className="flex items-center justify-between gap-gutter-sm"><span className="font-label text-label-sm uppercase tracking-widest text-light-tertiary">{cur.alt}</span><span className="font-mono text-mono-sm text-light-on-surface-variant">{size}</span></figcaption></figure>
    {images.length > 1 && <div className="grid grid-cols-5 gap-gutter-sm" role="group" aria-label={ui.gallery}>{images.map((m, i) => <button key={i} type="button" aria-label={m.alt} aria-pressed={i === n} onClick={() => setN(i)} className={`relative aspect-square rounded-sm overflow-hidden ${i === n ? "border-2 border-light-secondary" : "border border-light-outline-variant hover:border-light-secondary"}`}><Image src={m.src} alt="" fill sizes="120px" className="object-cover" /></button>)}</div>}
  </div>;
}
const Mark = () => <svg className="w-5 h-5 text-light-secondary shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 21V9M12 14C9.5 14 7 12 7 9.5C9.5 9.5 12 11.5 12 14ZM12 11C14.5 11 17 9 17 6.5C14.5 6.5 12 8.5 12 11Z" /></svg>;
export function Header({ brand, langs }: { brand: string; langs: { code: string; name: string; dir: string }[] }) {
  const { ui, lang, count } = useSite(); const path = usePathname(); const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const nav = [["", ui.home], ["/shop", ui.shop], ["/about", ui.story], ["/ingredients", ui.ingredients], ["/contact", ui.contact]];
  const links = (cls: string) => nav.map(([p, l]) => { const href = `/${lang}${p}`; const on = p ? path.startsWith(href) : path === href; return <Link key={p} href={href} aria-current={on ? "page" : undefined} className={`font-label text-label-md uppercase tracking-widest transition-colors hover:text-light-tertiary ${on ? "text-light-tertiary border-b border-light-secondary" : "text-light-on-surface"} ${cls}`}>{l}</Link>; });
  const langLinks = langs.length > 1 && langs.map((l) => l.code !== lang && <a key={l.code} href={path.replace(/^\/[^/]+/, `/${l.code}`)} lang={l.code} dir={l.dir} className="font-body text-body-md text-light-on-surface px-gutter-sm hover:text-light-tertiary">{l.name}</a>);
  const ic = "inline-flex items-center justify-center w-10 h-10 rounded-full border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container transition-colors";
  return <header className="sticky top-0 z-30 bg-light-surface border-b border-light-outline-variant">
    <div className="wrap h-16 lg:h-20 flex items-center justify-between gap-gutter-sm">
      <button type="button" className={`${ic} lg:hidden`} aria-label={open ? ui.close : ui.menu} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>{open ? <X size={18} /> : <Menu size={18} />}</button>
      <Link href={`/${lang}`} className="flex items-center gap-gutter-sm min-w-0"><Mark /><span className="font-headline text-[17px] sm:text-headline-sm font-semibold tracking-widest uppercase text-light-on-surface truncate">{brand}</span></Link>
      <nav className="hidden lg:flex items-center gap-gutter-xl">{links("pb-0.5")}</nav>
      <div className="flex items-center gap-gutter-sm"><nav aria-label={ui.language} className="hidden lg:flex">{langLinks}</nav>
        <Link href={`/${lang}/search`} aria-label={ui.search} className={`${ic} hidden sm:inline-flex`}><Search size={18} /></Link>
        <Link href={`/${lang}/cart`} aria-label={`${ui.bag} (${count})`} className="inline-flex items-center gap-gutter-sm border border-light-outline-variant bg-light-surface-container-low px-3 sm:px-gutter-md py-2 rounded-full text-light-on-surface hover:border-light-primary"><ShoppingBag size={18} /><span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-sm tabular-nums">{count}</span></Link></div>
    </div>
    {open && <nav id="mobile-menu" className="lg:hidden border-t border-light-outline-variant px-gutter-lg py-gutter-md flex flex-col items-start gap-gutter-md">{links("py-1")}<Link href={`/${lang}/search`} className="font-label text-label-md uppercase tracking-widest text-light-on-surface py-1">{ui.search}</Link><div className="-mx-gutter-sm">{langLinks}</div></nav>}
  </header>;
}
export type CartProduct = { id: number; name: string; size: string; price: number | null; inStock: boolean; img: { src: string; alt: string } | null; href: string };
export function CartPage({ products, t, payments, cities, freeFrom, currency }: { products: CartProduct[]; t: Record<string, string>; payments: { id: number; name: string }[]; cities: { name: string; fee: number | null; areas: string[] }[]; freeFrom: number | null; currency: string }) {
  const { lines, ready, set, clear, ui, lang } = useSite(); const [done, setDone] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [city, setCity] = useState(""); const [area, setArea] = useState(""); const [go, setGo] = useState(false); const [need, setNeed] = useState(false); const addr = useRef<HTMLFieldSetElement>(null); const pay = useRef<HTMLFieldSetElement>(null);
  const proceed = () => { const bad = [...(addr.current?.elements ?? [])].find((e) => !(e as HTMLInputElement).checkValidity() || ("value" in e && e.hasAttribute("required") && !String(e.value).trim())) as HTMLElement | undefined; setNeed(!!bad); setGo(!bad); (bad ? addr : pay).current?.scrollIntoView({ behavior: "smooth", block: "start" }); bad?.focus({ preventScroll: true }); };
  const rows = lines.flatMap((l) => { const p = products.find((x) => x.id === l.id); return p ? [{ ...p, qty: l.qty }] : []; });
  const $ = (n: number | null) => n === null ? ui.tbd : `${currency} ${n.toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
  const sub = rows.some((r) => r.price === null) ? null : rows.reduce((a, r) => a + r.price! * r.qty, 0);
  const base = cities.find((c) => c.name === city)?.fee ?? null; const shipping = base !== null && freeFrom !== null && sub !== null && sub >= freeFrom ? 0 : base;
  const areaList = cities.find((c) => c.name === city)?.areas ?? [];
  const total = sub === null || shipping === null ? null : sub + shipping; const n = rows.reduce((a, r) => a + r.qty, 0);
  const blocked = rows.some((r) => !r.inStock);
  const sums = <div className="flex flex-col gap-gutter-sm font-body text-body-md">{([[`${ui.subtotal} (${n})`, sub], [ui.shipping, shipping]] as const).map(([l, v]) => <div key={l} className="flex justify-between gap-gutter-sm"><span className="opacity-85">{l}</span><span className="font-mono text-mono-sm">{l === ui.shipping && !city ? ui.cityPick : $(v)}</span></div>)}<div className="flex justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant font-title text-title-md"><span>{ui.total}</span><span className="font-mono text-mono-sm">{city ? $(total) : ui.cityPick}</span></div></div>;
  const F = ({ id, label, hint, type = "text", auto, wide, opt }: { id: string; label: string; hint?: string; type?: string; auto?: string; wide?: boolean; opt?: boolean }) => <div className={`flex flex-col gap-gutter-xs ${wide ? "sm:col-span-2" : ""}`}><label htmlFor={id} className="lbl">{label}</label><input id={id} name={id} type={type} autoComplete={auto} required={!opt} maxLength={200} placeholder={hint} className="field" /></div>;
  const fs = "card p-gutter-lg grid grid-cols-1 sm:grid-cols-2 gap-gutter-md min-w-0"; const lg = "font-headline text-headline-sm text-light-on-surface float-start w-full sm:col-span-2 border-b border-light-outline-variant pb-gutter-sm";
  if (done) return <div className="wrap py-section"><div role="status" className="card p-gutter-xl text-center flex flex-col items-center gap-gutter-md"><Check className="w-14 h-14 p-3 rounded-full bg-light-secondary text-light-on-secondary" /><h1 className="d2">{ui.orderDone}</h1><p className="lead">{ui.orderNo}: <b dir="ltr">{done}</b></p><p className="lead">{ui.noPayment}</p><Link className="btn" href={`/${lang}`}>{ui.backHome}</Link></div></div>;
  return <><Hero small kicker={t.kicker} title={t.title}><Link href={`/${lang}/shop`} className="btn-line !py-3">{ui.keepShopping}</Link></Hero><div className="wrap py-gutter-xl lg:py-section flex flex-col gap-section">
    <section className="flex flex-col gap-gutter-xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-8 flex flex-col gap-gutter-md">
          {ready && !rows.length && <p className="card border-dashed p-gutter-xl text-center font-headline text-headline-sm">{ui.emptyCart}</p>}
          {rows.map((r) => <div key={r.id} className="card p-gutter-lg flex flex-wrap sm:flex-nowrap items-center gap-gutter-lg"><div className="relative w-24 h-28 rounded-sm overflow-hidden shrink-0">{r.img && <Image src={r.img.src} alt={r.img.alt} fill sizes="96px" className="object-cover" />}</div><div className="flex-1 min-w-40 flex flex-col gap-gutter-xs"><Link href={r.href} className="font-headline text-headline-sm hover:text-light-tertiary">{r.name}</Link><span className="font-mono text-mono-sm text-light-tertiary">{r.size}</span><span className="font-mono text-mono-sm text-light-on-surface-variant">{ui.unitPrice}: {$(r.price)}</span>{!r.inStock && <span className="text-body-sm text-light-error">{ui.outOfStock}</span>}</div><div className="flex flex-col items-start sm:items-end gap-gutter-sm"><Qty value={r.qty} onChange={(q) => set(r.id, q)} /><button type="button" onClick={() => set(r.id, 0)} className="inline-flex items-center gap-gutter-xs font-label text-label-sm uppercase tracking-wider text-light-tertiary"><Trash2 size={14} />{ui.remove}</button></div></div>)}
        </div>
        {rows.length > 0 && <div className="lg:col-span-4 card p-gutter-lg flex flex-col gap-gutter-md"><h2 className="font-headline text-headline-sm border-b border-light-outline-variant pb-gutter-sm">{ui.totals}</h2>{sums}<button type="button" onClick={proceed} className="btn-buy w-full">{ui.toCheckout}</button></div>}
      </div>
    </section>
    {rows.length > 0 && <section id="checkout" className="scroll-mt-24 pt-gutter-xl border-t border-light-outline-variant flex flex-col gap-gutter-xl">
      <div className="flex flex-col gap-gutter-xs"><span className="kick">{t.coKicker}</span><h2 className="d2">{t.coTitle}</h2></div>
      <form className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start" onSubmit={async (e) => { e.preventDefault(); if (busy || !go) return; setBusy(true); setErr(""); try { const r = await placeOrder(lang, rows.map((x) => ({ id: x.id, qty: x.qty })), Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>); if (r.ref) { clear(); setDone(r.ref); scrollTo(0, 0); } else setErr(r.error === "many" ? ui.tooMany : ui.formError); } catch { setErr(ui.formError); } setBusy(false); }}>
        <div className="lg:col-span-7 flex flex-col gap-gutter-xl min-w-0">
          <fieldset className={fs}><legend className={lg}>{t.customer}</legend>{F({ id: "fullName", label: ui.fullName, hint: ui.nameHint, auto: "name" })}{F({ id: "email", label: ui.email, hint: "you@example.com", type: "email", auto: "email" })}{F({ id: "phone", label: ui.phonePk, hint: "+92 3XX XXXXXXX", type: "tel", auto: "tel", wide: true })}</fieldset>
          <fieldset ref={addr} id="delivery" onChange={() => { setGo(false); setNeed(false); }} className={`${fs} scroll-mt-28`}><legend className={lg}>{t.address}</legend><div className="flex flex-col gap-gutter-xs sm:col-span-2"><label htmlFor="country" className="lbl">{ui.country}</label><select id="country" name="country" required autoComplete="country" defaultValue="PK" className="field"><option value="PK">{ui.countryPk}</option></select></div><div className="flex flex-col gap-gutter-xs"><label htmlFor="city" className="lbl">{ui.city}</label><select id="city" name="city" required autoComplete="off" value={city} onChange={(e) => { setCity(e.target.value); setArea(""); }} className="field"><option value="">{ui.cityPick}</option>{cities.map((c) => <option key={c.name}>{c.name}</option>)}<option value="__other">{ui.cityOther}</option></select></div>{city === "__other" && F({ id: "cityOther", label: ui.cityName, hint: ui.cityHint, auto: "address-level2" })}{city && !areaList.length ? F({ id: "area", label: ui.area, hint: ui.areaHint, auto: "address-level3" }) : <div className="flex flex-col gap-gutter-xs"><label htmlFor="area" className="lbl">{ui.area}</label><select id="area" name="area" required disabled={!city} autoComplete="off" value={area} onChange={(e) => setArea(e.target.value)} className="field disabled:opacity-60"><option value="">{city ? ui.areaPick : ui.areaCityFirst}</option>{areaList.map((a) => <option key={a}>{a}</option>)}<option value="__other">{ui.areaOther}</option></select></div>}{areaList.length > 0 && area === "__other" && F({ id: "areaOther", label: ui.areaName, hint: ui.areaHint, auto: "address-level3" })}{F({ id: "address", label: ui.street, hint: ui.streetHint, auto: "street-address", wide: true })}{F({ id: "postalCode", label: ui.postal, hint: ui.postalHint, auto: "postal-code" })}<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="sm:col-span-2 text-body-sm underline text-light-on-surface-variant">© {ui.areaCredit}</a><div className="sm:col-span-2 flex flex-col gap-gutter-sm"><span role="alert" className="font-body text-body-sm text-light-error">{need ? ui.addressFirst : ""}</span>{!go && <button type="button" onClick={proceed} className="btn-buy self-start">{ui.toCheckout}</button>}</div></fieldset>
          <fieldset ref={pay} className="scroll-mt-28 card p-gutter-lg flex flex-col gap-gutter-sm min-w-0"><legend className={lg}>{t.payment}</legend>{payments.map((p, i) => <label key={p.id} className="flex items-center gap-gutter-md border border-light-outline-variant bg-light-surface rounded-sm p-gutter-md cursor-pointer font-body text-body-md"><input type="radio" name="payment" value={p.id} defaultChecked={!i} className="accent-light-primary" />{p.name}</label>)}<p className="font-body text-body-sm text-light-on-surface-variant">{ui.noPayment}</p></fieldset>
        </div>
        <aside className="lg:col-span-5 bg-light-primary text-light-on-primary rounded-lg p-gutter-xl flex flex-col gap-gutter-lg border border-light-secondary min-w-0 lg:sticky lg:top-28">
          <h3 className="font-headline text-headline-md border-b border-soft-botanical-green pb-gutter-sm">{ui.summary}</h3>
          {rows.map((r) => <div key={r.id} className="flex items-center gap-gutter-md pb-gutter-md border-b border-light-outline"><div className="relative w-16 h-20 rounded-sm overflow-hidden shrink-0">{r.img && <Image src={r.img.src} alt="" fill sizes="64px" className="object-cover" />}</div><div className="flex-1"><div className="font-headline text-headline-sm">{r.name}</div><span className="font-mono text-mono-sm text-light-secondary">{r.size} × {r.qty}</span></div><span className="font-mono text-mono-sm">{$(r.price)}</span></div>)}
          {sums}
          <button disabled={busy || blocked || !go} aria-describedby="place-hint" className="btn3 w-full py-4">{busy ? ui.placing : ui.placeOrder}</button>
          {!go && <span id="place-hint" className="font-body text-body-sm text-center">{ui.proceedFirst}</span>}<span role="alert" className="font-body text-body-sm text-light-secondary text-center min-h-5">{err}</span>
          <div className="border-t border-light-outline pt-gutter-md flex flex-col gap-gutter-xs font-body text-body-sm"><span>{t.footNote}</span><span className="font-mono text-mono-sm text-light-secondary">{t.support}</span></div>
        </aside>
      </form>
    </section>}
  </div></>;
}
export type Ing = { id: number; name: string; part: string; text: string; img: { src: string; alt: string } | null };
export function Ingredients({ cats, t, hero }: { hero: { src: string; alt: string } | null; cats: { id: number; name: string; kicker: string; note: string; style: string; list: Ing[] }[]; t: Record<string, string> }) {
  const { ui } = useSite(); const [on, setOn] = useState(0); const [q, setQ] = useState("");
  const total = cats.reduce((a, c) => a + c.list.length, 0); const needle = q.trim().toLowerCase();
  const shown = cats.filter((c) => !on || c.id === on).map((c) => ({ ...c, list: c.list.filter((i) => !needle || i.name.toLowerCase().includes(needle)) })).filter((c) => c.list.length);
  return <>
    <Hero kicker={t.kicker} title={t.title} text={t.text} img={hero} />
    <section className="wrap pt-section pb-gutter-lg"><div className="flex flex-col gap-gutter-sm max-w-md"><label htmlFor="q" className="lbl uppercase tracking-wider">{t.searchLabel}</label><input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchHint} className="field" /></div>
      <div className="flex flex-wrap gap-gutter-sm pt-gutter-xl">{[{ id: 0, name: `${ui.all} (${total})` }, ...cats].map((c) => <button key={c.id} type="button" aria-pressed={on === c.id} onClick={() => setOn(c.id)} className={`px-5 py-2.5 rounded-full font-label text-label-md uppercase tracking-wider border transition-colors ${on === c.id ? "bg-light-primary text-light-on-primary border-light-primary" : "border-light-outline-variant bg-light-surface-container-low hover:border-light-secondary"}`}>{c.name}</button>)}</div></section>
    {!shown.length && <p className="wrap py-section lead" role="status">{ui.noMatch}</p>}
    {shown.map((c, i) => c.style === "band" ? <section key={c.id} className="bg-light-primary text-light-on-primary py-section"><div className="wrap flex flex-col gap-gutter-xl">{c.list.map((x) => <div key={x.id} className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center"><div className="lg:col-span-5 flex flex-col gap-gutter-sm"><span className="kick-gold">{c.kicker}</span><h2 className="d2">{x.name}</h2><span className="font-mono text-mono-sm text-light-secondary">{x.part}</span></div><div className="lg:col-span-7 flex flex-col gap-gutter-md"><p className="font-body text-body-lg opacity-90">{x.text}</p><span className="font-mono text-mono-sm text-light-secondary">{c.note}</span></div></div>)}</div></section>
      : <section key={c.id} className={`py-section ${i % 2 ? "bg-light-surface-container-low border-y border-light-outline-variant" : ""}`}><div className="wrap"><div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-xl pb-gutter-md border-b border-light-outline-variant"><div className="flex flex-col gap-gutter-xs"><span className="kick">{c.kicker}</span><h2 className="h2">{c.name}</h2></div><span className="font-mono text-mono-sm text-light-tertiary">{c.note}</span></div>
        <div className={`grid grid-cols-1 gap-gutter-lg ${c.style === "text" ? "sm:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-2 lg:grid-cols-3"}`}>{c.list.map((x) => <article key={x.id} className="group card overflow-hidden flex flex-col">{c.style === "cards" && x.img && <div className="relative w-full aspect-[4/3] overflow-hidden bg-light-surface-container"><Image src={x.img.src} alt={x.img.alt} fill sizes="(min-width:1024px) 33vw, (min-width:768px) 50vw, 100vw" className="object-cover transition-transform duration-surface-enter group-hover:scale-105" /></div>}<div className="p-gutter-lg flex flex-col gap-gutter-sm"><div className="flex flex-wrap items-baseline justify-between gap-gutter-sm"><h3 className="font-headline text-headline-sm">{x.name}</h3><span className="font-mono text-mono-sm text-light-tertiary">{x.part}</span></div><p className="font-body text-body-sm text-light-on-surface-variant text-pretty">{x.text}</p></div></article>)}</div></div></section>)}
  </>;
}
