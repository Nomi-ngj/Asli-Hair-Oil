"use client";
import { createContext, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link"; import Image from "next/image"; import { usePathname, useRouter } from "next/navigation";
import { Check, Copy, Menu, MessageCircle, Minus, Plus, Search, ShoppingBag, Trash2, X } from "lucide-react";
import { Hero } from "./ui"; import { checkCode, placeOrder } from "@/app/[lang]/actions"; import { bestPack, saving, type Pack } from "@/lib/packs"; import { discountOf, type Rule } from "@/lib/discount"; import { source, track } from "./analytics"; import { glide } from "./motion"; import { flyToCart } from "./fly"; import { MorphButton } from "./morph-button"; import { PhoneField, withCode, type DialOpt } from "./dial";
export type UI = Record<string, string>;
// pack = bottles in one pack (1 = a single bottle), qty = how many of that pack
type Line = { id: number; pack: number; qty: number };
type Live = Record<number, number | null>;
type Ctx = { lines: Line[]; ready: boolean; live: Live; set: (id: number, pack: number, qty: number) => void; add: (id: number, pack: number, qty: number, stock?: number | null, price?: number | null) => number; clear: () => void; ui: UI; lang: string; count: number; wa: string | null };
const C = createContext<Ctx>(null!);
export const useSite = () => useContext(C);
const STOCK_EVERY = 30_000; // how often an open product page or cart checks stock
const KEY = "asli-cart"; const CODE = "asli-code"; const ME = "asli-me";
// The customer's contact details and delivery address, kept on this device after an order (when "Save my details" is ticked)
// so the checkout form is filled in on their next order. Unticking the box forgets them.
const ME_FIELDS = ["fullName", "email", "phone", "phoneCc", "waSame", "whatsapp", "whatsappCc", "country", "city", "cityOther", "area", "areaOther", "address", "postalCode"];
const readMe = (): Record<string, string> | null => { try { const v = JSON.parse(localStorage.getItem(ME) ?? "null"); return v && typeof v === "object" ? Object.fromEntries(ME_FIELDS.filter((k) => typeof v[k] === "string").map((k) => [k, v[k].slice(0, 200)])) : null; } catch { return null; } };
const clean = (v: unknown): Line[] => Array.isArray(v) ? v.filter((l) => Number.isInteger(l?.id) && Number.isInteger(l?.qty) && l.qty > 0).map((l) => ({ id: l.id, pack: Number.isInteger(l.pack) && l.pack > 0 ? l.pack : 1, qty: Math.min(l.qty, 99) })) : [];
const same = (l: Line, id: number, pack: number) => l.id === id && l.pack === pack;
export const fmt = (currency: string, n: number) => `${currency} ${n.toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
export const packName = (ui: UI, n: number) => (n === 1 ? ui.bottle1 : ui.bottles.replace("{n}", String(n)));
const read = () => { try { return clean(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch { return []; } };
const unitsOf = (lines: Line[], id: number) => lines.reduce((a, l) => a + (l.id === id ? l.qty * l.pack : 0), 0);
// What a customer can still add of one product: total in stock (the latest check on a product page or the cart, otherwise what the page was rendered with),
// minus what is already in their bag. Until the bag is loaded this matches what the server rendered, so nothing jumps.
export function useLeft(id: number, stock: number | null | undefined, inStock: boolean) {
  const { live, lines, ready } = useSite(); const known = ready && id in live;
  const total = known ? live[id] : stock ?? null; const bag = ready ? unitsOf(lines, id) : 0;
  return { total, bag, out: known ? total === 0 : !inStock || total === 0, left: total == null ? null : Math.max(0, total - bag) };
}
type Left = ReturnType<typeof useLeft>;
export function Site({ children, ui, lang, wa = null }: { children: ReactNode; ui: UI; lang: string; wa?: string | null }) {
  const [lines, setLines] = useState<Line[]>([]); const [ready, setReady] = useState(false);
  useEffect(() => { setLines(read()); setReady(true); try { const c = new URLSearchParams(location.search).get("code"); if (c) localStorage.setItem(CODE, c.slice(0, 40)); } catch {} const f = (e: StorageEvent) => e.key === KEY && setLines(read()); addEventListener("storage", f);
    // Phones freeze tabs and pages they keep for the back button, and those miss changes made elsewhere: the bag is read again when one is shown.
    const again = () => { if (document.visibilityState === "visible") setLines((l) => { const n = read(); return JSON.stringify(n) === JSON.stringify(l) ? l : n; }); };
    addEventListener("pageshow", again); document.addEventListener("visibilitychange", again);
    return () => { removeEventListener("storage", f); removeEventListener("pageshow", again); document.removeEventListener("visibilitychange", again); }; }, []);
  // live: units left of each product. Checked once when a product page or the cart opens, then every 30 seconds while it is on screen.
  // Leaving the page stops its timer, and a hidden tab pauses it. Other pages have no timer and use the stock they were rendered with.
  const [live, setLive] = useState<Live>({}); const liveRef = useRef<Live>({}); const lastLive = useRef("");
  const path = usePathname(); const watched = /^\/[^/]+\/(cart|product\/[^/]+)\/?$/.test(path) ? path : "";
  useEffect(() => {
    if (!watched) { lastLive.current = ""; liveRef.current = {}; setLive({}); return; }
    const take = (t: string) => { if (t === lastLive.current) return; try { const j = JSON.parse(t); if (j && typeof j === "object") { lastLive.current = t; liveRef.current = j; setLive(j); } } catch {} };
    let timer: ReturnType<typeof setInterval> | undefined; let req: AbortController | undefined;
    const load = () => { req?.abort(); const c = (req = new AbortController()); fetch("/stock", { cache: "no-store", signal: c.signal }).then((r) => (r.ok ? r.text() : "")).then((t) => { if (t && !c.signal.aborted) take(t); }).catch(() => {}); };
    const stop = () => { clearInterval(timer); timer = undefined; req?.abort(); };
    const sync = () => { stop(); if (document.visibilityState === "visible") { load(); timer = setInterval(load, STOCK_EVERY); } };
    sync(); document.addEventListener("visibilitychange", sync);
    return () => { stop(); document.removeEventListener("visibilitychange", sync); };
  }, [watched]);
  const save = (n: Line[]) => { n = clean(n); setLines(n); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {} };
  const set = (id: number, pack: number, qty: number) => { const l = read(); save(l.some((x) => same(x, id, pack)) ? l.map((x) => same(x, id, pack) ? { id, pack, qty } : x) : [...l, { id, pack, qty }]); };
  // Never more in the bag than is in stock: what is already in the bag counts too. Returns how many packs were added (0 = none).
  const add = (id: number, pack: number, qty: number, stock?: number | null, price?: number | null) => {
    const cur = read(); const total = id in liveRef.current ? liveRef.current[id] : stock ?? null; let q = qty;
    if (total != null) q = Math.min(qty, Math.floor((total - unitsOf(cur, id)) / pack)); if (q < 1) return 0;
    set(id, pack, (cur.find((l) => same(l, id, pack))?.qty ?? 0) + q); track("add", { product: id, qty: q * pack, ...(price != null ? { value: price * q } : {}) }); return q;
  };
  return <C.Provider value={{ lines, ready, live, set, add, clear: () => save([]), ui, lang, wa, count: lines.reduce((a, l) => a + l.qty * l.pack, 0) }}>{children}</C.Provider>;
}
export function Qty({ value, onChange, max = 99 }: { value: number; onChange: (n: number) => void; max?: number }) {
  const { ui } = useSite(); const b = "w-10 h-10 flex items-center justify-center hover:bg-light-surface-container transition-colors disabled:opacity-40";
  return <div className="inline-flex items-center border border-light-outline-variant bg-light-surface rounded-sm text-light-on-surface">
    <button type="button" aria-label={ui.less} className={b} onClick={() => onChange(Math.max(1, value - 1))}><Minus size={16} /></button>
    <span className="w-10 text-center font-mono text-mono-sm tabular-nums" aria-live="polite">{value}</span>
    <button type="button" aria-label={ui.more} className={b} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}><Plus size={16} /></button></div>;
}
export function AddButton({ id, className, disabled, light }: { id: number; className: string; disabled?: boolean; light?: boolean }) {
  const { add, ui } = useSite(); const [ok, setOk] = useState(false);
  return <div className="flex flex-wrap items-center gap-gutter-md"><MorphButton disabled={disabled} className={className} label={ui.addToCart} onPress={(b) => { if (add(id, 1, 1) > 0) { setOk(true); flyToCart(b); } }}><ShoppingBag size={18} />{disabled ? ui.outOfStock : ui.addToCart}</MorphButton><span role="status" className={`font-body text-body-sm ${light ? "text-light-tertiary" : "text-light-secondary"}`}>{ok ? ui.added : ""}</span></div>;
}
// stock: bottles left (null = not counted). low: show "Only n left" at or below this.
// "Only n left" counts what the customer can still add; once all of it is in their bag, it says so.
export const Few = ({ s, low, className }: { s: Left; low?: number; className: string }) => { const { ui } = useSite(); if (s.out || s.left == null) return null;
  return s.left === 0 ? <span className={`font-label text-label-md ${className}`}>{(ui.allInBag || "{n}").replace("{n}", String(s.total))}</span> : s.left <= (low ?? 10) ? <span className={`font-label text-label-md ${className}`}>{ui.fewLeft.replace("{n}", String(s.left))}</span> : null; };
// The live stock line on a product card: "Out of stock", "Only n left", or nothing.
export function StockNote({ id, stock, low, inStock }: { id: number; stock: number | null; low: number; inStock: boolean }) { const { ui } = useSite(); const s = useLeft(id, stock, inStock); return s.out ? <span className="font-label text-label-md text-light-error">{ui.outOfStock}</span> : <Few s={s} low={low} className="text-light-error" />; }
// the pack to use: the chosen one if it still fits, otherwise the best one that does
export const fitPack = (packs: Pack[], pack: number, fits: (n: number) => boolean) => (fits(pack) ? pack : bestPack(packs.filter((p) => fits(p.n)))?.n ?? pack);
const fitsIn = (stock: number | null | undefined) => (n: number) => stock == null || n <= stock;
// Sold out: instead of a dead button, a WhatsApp link so the customer can ask to hear when it is back (when the WhatsApp chat is on).
function Notify({ name, className }: { name: string; className: string }) {
  const { ui, wa } = useSite(); if (!wa) return null;
  return <a href={`https://wa.me/${wa}?text=${encodeURIComponent((ui.notifyText || "").replace("{name}", name))}`} target="_blank" rel="noopener noreferrer" className={className}><MessageCircle size={18} aria-hidden />{ui.notifyMe}</a>;
}
// "Buy Now": puts the product in the bag and opens the checkout. However many times it is tapped while the checkout opens, it counts once.
// The lock is a ref, not state, so a second tap is stopped even before React has drawn the first one. It opens again if the page did not change.
function BuyNow({ className, onBuy }: { className: string; onBuy: () => void }) {
  const { ui, lang } = useSite(); const router = useRouter(); const [going, start] = useTransition(); const lock = useRef(false);
  useEffect(() => { if (!going) lock.current = false; }, [going]);
  useEffect(() => { const back = (e: PageTransitionEvent) => { if (e.persisted) lock.current = false; }; addEventListener("pageshow", back); return () => removeEventListener("pageshow", back); }, []);
  return <button type="button" className={`${className} ${going ? "opacity-70 cursor-progress" : ""}`} aria-busy={going} onClick={() => { if (lock.current) return; lock.current = true; onBuy(); start(() => router.push(`/${lang}/cart#checkout`)); }}>{ui.buyNow}</button>;
}
export function BuyBox({ id, inStock, packs, currency, stock, low, name = "" }: { id: number; inStock: boolean; packs: Pack[]; currency: string; stock?: number | null; low?: number; name?: string }) {
  const { add, ui, wa } = useSite(); const [q, setQ] = useState(1); const [ok, setOk] = useState(false); const s = useLeft(id, stock, inStock);
  const fits = fitsIn(s.left); const best = bestPack(packs.filter((p) => fitsIn(s.total)(p.n))); const [chosen, setPack] = useState(1); const pack = fitPack(packs, chosen, fits); const single = packs.find((p) => p.n === 1)?.price ?? 0;
  const max = s.left == null ? 99 : Math.max(1, Math.floor(s.left / pack)); const qty = Math.min(q, max); const can = !s.out && fits(pack); const full = !s.out && s.left === 0;
  return <div className="card p-gutter-lg flex flex-col gap-gutter-md text-light-on-surface">
    {packs.length > 1 && <fieldset className="flex flex-col gap-gutter-sm"><legend className="lbl uppercase tracking-wider mb-gutter-sm">{ui.choosePack}</legend>{packs.map((p) => { const save = saving(p, single), on = p.n === pack, off = !fits(p.n); return <label key={p.n} className={`relative flex items-center gap-gutter-md rounded-sm border p-gutter-md transition-colors ${off ? "opacity-50 cursor-not-allowed" : "cursor-pointer"} ${on ? "border-light-secondary bg-light-surface-container-low ring-1 ring-light-secondary" : "border-light-outline-variant bg-light-surface hover:border-light-secondary"}`}>
      <input type="radio" name="pack" value={p.n} checked={on} disabled={off} onChange={() => { setPack(p.n); setOk(false); }} className="accent-light-primary w-4 h-4 shrink-0" />
      <span className="flex-1 min-w-0 flex flex-col"><span className="font-title text-title-md">{packName(ui, p.n)}</span>{p.n > 1 && <span className="font-body text-body-sm text-light-on-surface-variant">{ui.perBottle.replace("{amount}", fmt(currency, Math.round(p.price / p.n)))}</span>}</span>
      <span className="flex flex-col items-end gap-1 shrink-0"><span className="font-mono text-mono-sm font-semibold tabular-nums">{fmt(currency, p.price)}</span>{save > 0 && <span className="rounded-full bg-light-secondary text-light-on-secondary px-2 py-0.5 font-label text-label-sm whitespace-nowrap">{ui.save.replace("{amount}", fmt(currency, save))}</span>}</span>
      {best?.n === p.n && <span className="absolute -top-2.5 end-gutter-md rounded-full bg-light-primary text-light-on-primary px-2.5 py-0.5 font-label text-label-sm uppercase tracking-wider">{ui.bestValue}</span>}</label>; })}</fieldset>}
    <div className="flex items-center justify-between"><span className="lbl uppercase tracking-wider">{ui.quantity}</span><Qty value={qty} max={max} onChange={setQ} /></div><Few s={s} low={low} className="text-light-error text-center" />
    {s.out && wa ? <><p className="text-center font-label text-label-md text-light-error">{ui.soldOut}</p><Notify name={name} className="btn-buy w-full py-4 justify-center" /></> : <MorphButton center disabled={!can} className="btn-buy w-full py-4" label={ui.addToCart} onPress={(b) => { const n = add(id, pack, qty, s.total, packs.find((p) => p.n === pack)?.price); setOk(n > 0); if (n > 0) flyToCart(b); }}><ShoppingBag size={18} />{s.out ? ui.outOfStock : ui.addToCart}</MorphButton>}
    {!s.out && <BuyNow className="btn2 w-full" onBuy={() => { if (!full) add(id, pack, qty, s.total, packs.find((p) => p.n === pack)?.price); }} />}
    <span role="status" className="font-body text-body-sm text-light-tertiary text-center empty:hidden">{ok ? ui.added : ""}</span></div>;
}
// The pack choice on the dark featured band of the home page: price, packs and buttons together.
// light: for a light card (the shop page) instead of the dark green band
export function PackBuy({ id, inStock, packs, currency, tbd, light, stock, low, name = "" }: { id: number; inStock: boolean; packs: Pack[]; currency: string; tbd: string; light?: boolean; stock?: number | null; low?: number; name?: string }) {
  const { add, ui, wa } = useSite(); const [ok, setOk] = useState(false); const s = useLeft(id, stock, inStock);
  const fits = fitsIn(s.left); const best = bestPack(packs.filter((p) => fitsIn(s.total)(p.n))); const [chosen, setPack] = useState(1); const pack = fitPack(packs, chosen, fits); const can = !s.out && fits(pack); const full = !s.out && s.left === 0; const single = packs.find((p) => p.n === 1)?.price ?? 0; const cur = packs.find((p) => p.n === pack);
  return <div className="flex flex-col gap-gutter-md">
    <div className="flex flex-wrap items-baseline gap-x-gutter-md gap-y-1"><span className={`price tabular-nums ${light ? "" : "!text-light-secondary"}`}>{cur ? fmt(currency, cur.price) : tbd}</span>{cur && cur.n > 1 && <span className={`font-body text-body-md ${light ? "text-light-on-surface-variant" : "opacity-90"}`}>{packName(ui, cur.n)} · {ui.perBottle.replace("{amount}", fmt(currency, Math.round(cur.price / cur.n)))}</span>}</div>
    {packs.length > 1 && <fieldset className="flex flex-col gap-gutter-sm"><legend className={`${light ? "kick" : "kick-gold"} mb-gutter-sm`}>{ui.choosePack}</legend><div className="grid grid-cols-3 gap-2 sm:gap-gutter-sm pt-2">{packs.map((p) => { const save = saving(p, single), on = p.n === pack, off = !fits(p.n); return <label key={p.n} className={`relative flex flex-col items-center text-center gap-1 rounded-md border px-2 pt-4 pb-3 transition-colors ${off ? "opacity-40 cursor-not-allowed" : "cursor-pointer"} focus-within:ring-2 focus-within:ring-light-secondary ${on ? (light ? "bg-light-primary text-light-on-primary border-light-primary" : "bg-light-secondary text-light-on-secondary border-light-secondary") : light ? "border-light-outline-variant bg-light-surface hover:border-light-secondary" : "border-light-secondary/50 hover:border-light-secondary hover:bg-light-on-primary/5"}`}>
      <input type="radio" name="home-pack" value={p.n} checked={on} disabled={off} onChange={() => { setPack(p.n); setOk(false); }} className="sr-only" />
      {best?.n === p.n && <span className={`absolute -top-2.5 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 font-label text-[10px] sm:text-label-sm uppercase tracking-wider ${on && !light ? "bg-light-primary text-light-on-primary border border-light-secondary" : "bg-light-secondary text-light-on-secondary"}`}>{ui.bestValue}</span>}
      <span className="font-title text-title-md">{packName(ui, p.n)}</span><span className="font-mono text-mono-sm font-semibold tabular-nums">{fmt(currency, p.price)}</span>
      <span className={`font-label text-label-sm min-h-4 ${on ? (light ? "text-light-secondary" : "") : light ? "text-light-tertiary" : "text-light-secondary"}`}>{save > 0 ? ui.save.replace("{amount}", fmt(currency, save)) : "\u00a0"}</span></label>; })}</div></fieldset>}
    {s.out && wa && <span className={`font-label text-label-md ${light ? "text-light-error" : "text-light-secondary"}`}>{ui.soldOut}</span>}
    <div className="flex flex-col sm:flex-row flex-wrap gap-gutter-sm">{s.out && wa ? <Notify name={name} className={light ? "btn-buy" : "btn3"} /> : <MorphButton disabled={!can} className={light ? "btn-buy" : "btn3"} label={ui.addToCart} onPress={(b) => { const n = add(id, pack, 1, s.total, cur?.price); setOk(n > 0); if (n > 0) flyToCart(b); }}><ShoppingBag size={18} />{s.out ? ui.outOfStock : ui.addToCart}</MorphButton>}{!s.out && <BuyNow className={light ? "btn2" : "btn-line"} onBuy={() => { if (!full) add(id, pack, 1, s.total); }} />}</div>
    <Few s={s} low={low} className={light ? "text-light-error" : "text-light-secondary"} />
    <span role="status" className={`font-body text-body-sm empty:hidden ${light ? "text-light-tertiary" : "text-light-secondary"}`}>{ok ? ui.added : ""}</span></div>;
}
export function Gallery({ images, size }: { images: { src: string; alt: string }[]; size: string }) {
  const { ui } = useSite(); const [n, setN] = useState(0); const cur = images[n] ?? images[0]; if (!cur) return null;
  return <div className="flex flex-col gap-gutter-md">
    <figure data-pic className="card p-gutter-md flex flex-col gap-gutter-sm"><div className="relative w-full aspect-square overflow-hidden rounded-sm bg-light-surface-container"><Image src={cur.src} alt={cur.alt} fill preload sizes="(min-width:1024px) 58vw, 100vw" className="object-cover" /></div>
</figure>
    {images.length > 1 && <div className="grid grid-cols-5 gap-gutter-sm" role="group" aria-label={ui.gallery}>{images.map((m, i) => <button key={i} type="button" aria-label={m.alt} aria-pressed={i === n} onClick={() => setN(i)} className={`relative aspect-square rounded-sm overflow-hidden ${i === n ? "border-2 border-light-secondary" : "border border-light-outline-variant hover:border-light-secondary"}`}><Image src={m.src} alt="" fill sizes="120px" className="object-cover" /></button>)}</div>}
  </div>;
}
const Mark = () => <svg className="leaf w-5 h-5 text-light-secondary shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 21V9M12 14C9.5 14 7 12 7 9.5C9.5 9.5 12 11.5 12 14ZM12 11C14.5 11 17 9 17 6.5C14.5 6.5 12 8.5 12 11Z" /></svg>;
// Phones only: a bar stuck to the bottom of the screen with the price and Add to Cart, while the buy box is out of view.
export function BuyBar({ id, name, price, currency, inStock, stock }: { id: number; name: string; price: number | null; currency: string; inStock: boolean; stock: number | null }) {
  const { add, ui, wa } = useSite(); const s = useLeft(id, stock, inStock); const [show, setShow] = useState(false); const [ok, setOk] = useState(false);
  useEffect(() => { const el = document.getElementById("buy"); if (!el || typeof IntersectionObserver === "undefined") return; const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting)); io.observe(el); return () => io.disconnect(); }, []);
  if (price == null) return null;
  return <div data-buybar={show ? "on" : "off"} aria-hidden={!show || undefined} inert={!show || undefined} className={`lg:hidden fixed inset-x-0 bottom-0 z-30 bg-light-surface text-light-on-surface border-t border-light-outline-variant shadow-[0_-10px_30px_-12px_rgb(0_0_0/0.3)] px-gutter-md py-3 flex items-center gap-gutter-md transition-transform duration-300 ${show ? "translate-y-0" : "translate-y-full"}`}>
    <span className="flex-1 min-w-0 flex flex-col"><span className="font-body text-body-sm truncate">{name}</span><span className="font-mono text-mono-sm font-semibold tabular-nums">{fmt(currency, price)}</span></span>
    {s.out ? (wa ? <Notify name={name} className="btn-buy !px-4 !py-3 !text-[12px]" /> : <span className="font-label text-label-md text-light-error">{ui.soldOut}</span>)
      : <button type="button" className="btn-buy !px-5 !py-3" onClick={(e) => { const n = add(id, 1, 1, s.total, price); setOk(n > 0); if (n > 0) flyToCart(e.currentTarget); }}>{ok ? <Check size={18} aria-hidden /> : <ShoppingBag size={18} aria-hidden />}{ok ? ui.added : ui.addToCart}</button>}
  </div>;
}
export function Header({ brand, langs }: { brand: string; langs: { code: string; name: string; dir: string }[] }) {
  const { ui, lang, count } = useSite(); const path = usePathname(); const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const nav = [["", ui.home], ["/product", ui.shop], ["/about", ui.story], ["/ingredients", ui.ingredients], ["/contact", ui.contact]];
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
        <Link data-cart href={`/${lang}/cart`} aria-label={`${ui.bag}: ${packName(ui, count)}`} title={packName(ui, count)} className="inline-flex items-center gap-gutter-sm border border-light-outline-variant bg-light-surface-container-low px-3 sm:px-gutter-md py-2 rounded-full text-light-on-surface hover:border-light-primary"><ShoppingBag size={18} /><span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-sm tabular-nums">{count}</span></Link></div>
    </div>
    {open && <nav id="mobile-menu" className="lg:hidden border-t border-light-outline-variant px-gutter-lg py-gutter-md flex flex-col items-start gap-gutter-md">{links("py-1")}<Link href={`/${lang}/search`} className="font-label text-label-md uppercase tracking-widest text-light-on-surface py-1">{ui.search}</Link><div className="-mx-gutter-sm">{langLinks}</div></nav>}
  </header>;
}
// manual: paid by transfer (bank, Easypaisa, JazzCash), with the account details shown and a payment screenshot to upload
export type PayMethod = { id: number; name: string; manual: boolean; bank: string; title: string; account: string; iban: string; note: string };
const MAX_SHOT = 10 * 1024 * 1024;
// Phone pictures are made smaller (and turned into a JPG) before they are sent, so the upload is quick on mobile data.
async function shrink(f: File): Promise<Blob> {
  try { const b = await createImageBitmap(f); const k = Math.min(1, 1800 / Math.max(b.width, b.height)); const c = document.createElement("canvas"); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext("2d")!.drawImage(b, 0, 0, c.width, c.height);
    const out = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85)); return out && out.size < f.size ? out : f; } catch { return f; }
}
// A picked screenshot: checked here first, so a wrong file is caught before Review Order.
export const okShot = (f: File | undefined | null) => !!f && f.size > 0 && f.size <= MAX_SHOT && (f.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif|avif)$/i.test(f.name));
export async function shotData(f: File) { const fd = new FormData(); fd.append("proof", await shrink(f), "proof.jpg"); return fd; }
export type CartProduct = { id: number; name: string; size: string; price: number | null; packs: Pack[]; inStock: boolean; stock: number | null; img: { src: string; alt: string } | null; href: string };
// lands: the countries you deliver to, each with its cities and areas (name: saved on the order, label: in the customer's language)
export type Land = { code: string; label: string; cities: { name: string; label: string; fee: number | null; areas: { name: string; label: string }[] }[] };
export function CartPage({ products, t, payments, lands, dials, freeFrom, freeBottles, flat, currency }: { products: CartProduct[]; t: Record<string, string>; payments: PayMethod[]; lands: Land[]; dials: DialOpt[]; freeFrom: number | null; freeBottles: number | null; flat: number | null; currency: string }) {
  const { lines, ready, set, clear, ui, lang, live } = useSite(); const [done, setDone] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [land, setLand] = useState(lands[0]?.code ?? ""); const [city, setCity] = useState(""); const [area, setArea] = useState(""); const cities = lands.find((l) => l.code === land)?.cities ?? []; const counted = useRef(false);
  const [keep, setKeep] = useState(true); const [me, setMe] = useState<Record<string, string> | null>(null); const formRef = useRef<HTMLFormElement>(null); const filled = useRef(new WeakSet<Element>());
  useEffect(() => { const m = readMe(); if (!m) return; setMe(m); if ("waSame" in m) setWaSame(m.waSame === "on"); const l = lands.find((x) => x.code === m.country); if (!l) return; setLand(l.code);
    const c = l.cities.find((x) => x.name === m.city); if (c || m.city === "__other") { setCity(m.city); if (c?.areas.some((a) => a.name === m.area) || (c?.areas.length && m.area === "__other")) setArea(m.area); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Typed fields are filled once each, as they appear (some only show after a city or area is chosen), and only while still empty.
  useEffect(() => { const f = formRef.current; if (!me || !f) return; for (const k of ME_FIELDS) { const el = f.elements.namedItem(k); if (el instanceof HTMLInputElement && el.type !== "hidden" && el.type !== "checkbox" && !filled.current.has(el)) { filled.current.add(el); if (!el.value && me[k]) el.value = me[k]; } } });
  const remember = (on: boolean) => { setKeep(on); if (!on) try { localStorage.removeItem(ME); } catch {} };
  const [payId, setPayId] = useState(String(payments[0]?.id ?? "")); const method = payments.find((p) => String(p.id) === payId); const manual = !!method?.manual;
  const [shot, setShot] = useState<File | null>(null); const [shotUrl, setShotUrl] = useState(""); const [shotErr, setShotErr] = useState(""); const [copied, setCopied] = useState(""); const [waSame, setWaSame] = useState(true); const [doneManual, setDoneManual] = useState(false);
  useEffect(() => () => { if (shotUrl) URL.revokeObjectURL(shotUrl); }, [shotUrl]);
  const pick = (input: HTMLInputElement) => { const f = input.files?.[0]; setShotErr(""); if (!f) { setShot(null); setShotUrl(""); return; } if (!okShot(f)) { input.value = ""; setShot(null); setShotUrl(""); setShotErr(ui.payShotBad); return; } setShot(f); setShotUrl(URL.createObjectURL(f)); };
  const copy = (k: string, v: string) => { navigator.clipboard?.writeText(v).then(() => { setCopied(k); setTimeout(() => setCopied((c) => (c === k ? "" : c)), 2000); }); };
  // Proceed and Review Order take the customer to the first part of the form that is not complete, and that part
  // is outlined in red for 3 seconds. When everything is filled in, Proceed goes straight to the Review Order button.
  const goRef = useRef<HTMLButtonElement>(null); const [flash, setFlash] = useState(""); const flashT = useRef<ReturnType<typeof setTimeout>>(undefined);
  const firstGap = () => (["customer", "delivery", "payment"].map((id) => document.getElementById(id)).find((s) => s && [...s.querySelectorAll("input, select, textarea")].some(wrong)) ?? null);
  const point = (s: HTMLElement) => { glide(s); clearTimeout(flashT.current); setFlash(""); requestAnimationFrame(() => setFlash(s.id)); flashT.current = setTimeout(() => setFlash(""), 3000); };
  const proceed = () => { const s = firstGap(); if (s) point(s); else if (goRef.current) glide(goRef.current, "center"); };
  // review: the filled-in details, shown on their own screen before the order is placed. The form stays (hidden) so Edit keeps everything typed.
  const [review, setReview] = useState<Record<string, string> | null>(null);
  // the floating WhatsApp button would sit on top of Place Order, so it steps aside on the review screen
  useEffect(() => { document.documentElement.toggleAttribute("data-review", !!review); return () => document.documentElement.removeAttribute("data-review"); }, [review]);
  useEffect(() => { const f = () => { if (location.hash !== "#review") setReview(null); }; addEventListener("popstate", f); return () => removeEventListener("popstate", f); }, []);
  const edit = (to: string) => { setReview(null); setErr(""); if (location.hash === "#review") history.back(); setTimeout(() => document.getElementById(to)?.scrollIntoView({ block: "start" }), 50); };
  const [rule, setRule] = useState<Rule | null>(null); const [codeIn, setCodeIn] = useState(""); const [codeMsg, setCodeMsg] = useState(""); const [checking, setChecking] = useState(false);
  const codeErr = (e?: string) => (({ bad: ui.codeBad, expired: ui.codeExpired, used: ui.codeUsed, first: ui.codeFirst, many: ui.tooMany } as Record<string, string>)[e ?? ""] ?? ui.codeBad);
  const apply = async (c: string, quiet = false) => { c = c.trim(); if (!c || checking) return; setChecking(true); try { const r = await checkCode(c); if (r.rule) { setRule(r.rule); setCodeIn(""); setCodeMsg(""); try { localStorage.setItem(CODE, r.rule.code); } catch {} } else { setRule(null); if (!quiet) setCodeMsg(codeErr(r.error)); else try { localStorage.removeItem(CODE); } catch {} } } catch { if (!quiet) setCodeMsg(ui.formError); } setChecking(false); };
  const unapply = () => { setRule(null); setCodeMsg(""); try { localStorage.removeItem(CODE); } catch {} };
  useEffect(() => { try { const c = localStorage.getItem(CODE); if (c) apply(c, true); } catch {} }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Every empty or wrong field is marked at once. A mark goes away as soon as that field is fixed.
  const wrong = (e: Element): e is HTMLInputElement => (e instanceof HTMLInputElement || e instanceof HTMLSelectElement || e instanceof HTMLTextAreaElement) && !e.disabled && (!e.checkValidity() || (e.required && !String(e.value).trim()));
  const recheck = (e: EventTarget) => { if (e instanceof Element && e.hasAttribute("aria-invalid") && !wrong(e)) { e.removeAttribute("aria-invalid"); if (!e.closest("form")?.querySelector("[aria-invalid]")) setErr(""); } };
  // a pack the shop no longer offers cannot be ordered, so it is shown like an item out of stock
  const all = lines.flatMap((l) => { const p = products.find((x) => x.id === l.id); if (!p) return []; const k = p.packs.find((x) => x.n === l.pack); const known = p.id in live; // live stock from the server, once it has arrived
    return [{ ...p, stock: known ? live[p.id] : p.stock, key: `${l.id}-${l.pack}`, pack: l.pack, qty: l.qty, price: l.pack === 1 ? p.price : k?.price ?? null, inStock: (known ? live[p.id] !== 0 : p.inStock) && (l.pack === 1 || !!k) }]; });
  // How much of each line can be ordered: lines higher in the bag get the stock first. Out of stock lines (0) stay in the bag,
  // greyed out, but are left out of the totals and the order, so the customer can still check out with the rest.
  const fit = ((left: Map<number, number>) => all.map((r) => { if (!r.inStock) return 0; if (r.stock === null) return r.qty; const have = left.get(r.id) ?? r.stock; const q = Math.max(0, Math.min(r.qty, Math.floor(have / r.pack))); left.set(r.id, have - q * r.pack); return q; }))(new Map());
  const rows = all.flatMap((r, i) => (fit[i] > 0 ? [{ ...r, qty: fit[i] }] : []));
  // a line with more than is left is lowered to what is left (once the live numbers are in), and says so
  const [lowered, setLowered] = useState<string[]>([]);
  useEffect(() => { if (!ready) return; all.forEach((r, i) => { if (fit[i] > 0 && fit[i] < r.qty && r.id in live) { set(r.id, r.pack, fit[i]); setLowered((x) => (x.includes(r.key) ? x : [...x, r.key])); } }); }, [ready, live, lines]); // eslint-disable-line react-hooks/exhaustive-deps
  const $ = (n: number | null) => n === null ? ui.tbd : fmt(currency, n);
  const sub = rows.some((r) => r.price === null) ? null : rows.reduce((a, r) => a + r.price! * r.qty, 0);
  const below = !!rule && rule.min !== null && sub !== null && sub < rule.min; const off = rule && sub !== null && !below ? discountOf(rule, sub) : 0; const after = sub === null ? null : sub - off;
  const n = rows.reduce((a, r) => a + r.qty * r.pack, 0); const free = (freeBottles !== null && n >= freeBottles) || (freeFrom !== null && after !== null && after >= freeFrom);
  const base = cities.find((c) => c.name === city)?.fee ?? flat; const shipping = free ? 0 : base;
  const areaList = cities.find((c) => c.name === city)?.areas ?? [];
  const total = after === null || shipping === null ? null : after + shipping; const known = !!city || free || flat !== null;
  // bottles of each product in the bag, against what is left in stock
  const want = new Map<number, number>(); rows.forEach((r) => want.set(r.id, (want.get(r.id) ?? 0) + r.qty * r.pack));
  const short = (r: { id: number; stock: number | null }) => r.stock !== null && (want.get(r.id) ?? 0) > r.stock;
  const blocked = !rows.length || rows.some(short);
  const sums = <div className="flex flex-col gap-gutter-sm font-body text-body-md">{([[`${ui.subtotal} (${packName(ui, n)})`, sub], ...(off > 0 ? [[`${ui.discount} (${rule!.code})`, -off]] : []), [ui.shipping, shipping]] as [string, number | null][]).map(([l, v]) => <div key={l} className="flex justify-between gap-gutter-sm"><span className="opacity-85">{l}</span><span className="font-mono text-mono-sm" dir="ltr">{l === ui.shipping && !known ? ui.cityPick : v !== null && v < 0 ? `− ${fmt(currency, -v)}` : $(v)}</span></div>)}<div className="flex justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant font-title text-title-md"><span>{ui.total}</span><span className="font-mono text-mono-sm">{known ? $(total) : ui.cityPick}</span></div></div>;
  const place = async () => { if (busy || !review) return; if (manual && !shot) { edit("payment"); return; } setBusy(true); setErr(""); try { const r = await placeOrder(lang, rows.map((x) => ({ id: x.id, pack: x.pack, qty: x.qty })), { ...review, src: JSON.stringify(source()), code: rule && !below ? rule.code : "" }, manual && shot ? await shotData(shot) : undefined);
    if (r.ref) { try { if (keep) localStorage.setItem(ME, JSON.stringify(Object.fromEntries(ME_FIELDS.map((k) => [k, review[k] ?? ""])))); else localStorage.removeItem(ME); } catch {} track("order", { oref: r.ref, value: total ?? sub ?? undefined, qty: rows.reduce((n, x) => n + x.qty * x.pack, 0), ids: rows.map((x) => x.id) }); if (rows.length === all.length) clear(); else rows.forEach((x) => set(x.id, x.pack, 0)); setLowered([]); setReview(null); history.replaceState(null, "", location.pathname); setDoneManual(manual); setDone(r.ref); scrollTo(0, 0); } else if (r.error === "code") { const m = r.code === "min" && rule?.min != null ? ui.codeMin.replace("{amount}", fmt(currency, rule.min)) : codeErr(r.code); setRule(null); setCodeMsg(m); setErr(m); } else setErr(r.error === "many" ? ui.tooMany : r.error === "phone" ? ui.phoneWrong : r.error === "stock" ? ui.stockGone : r.error === "proof" ? ui.payShotBad : ui.formError); } catch { setErr(ui.formError); } setBusy(false); };
  // discount code entry: in the bag totals (light card) and on the review screen (dark panel)
  const codeBox = (id: string, dark: boolean) => { const ok = dark ? "text-light-secondary" : "text-light-tertiary", bad = dark ? "text-light-secondary" : "text-light-error";
    return <div className="flex flex-col gap-gutter-xs">{rule ? <div className="flex flex-wrap items-center justify-between gap-gutter-sm font-body text-body-sm"><span className={ok} role="status">{ui.codeOk.replace("{code}", rule.code)}</span><button type="button" onClick={unapply} className="underline">{ui.removeCode}</button></div>
      : <><label htmlFor={id} className="font-label text-label-md uppercase tracking-wider">{ui.discountCode}</label><div className="flex gap-gutter-sm"><input id={id} value={codeIn} onChange={(e) => setCodeIn(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply(codeIn); } }} maxLength={40} autoComplete="off" autoCapitalize="characters" spellCheck={false} dir="ltr" className="field flex-1 min-w-0 uppercase" /><button type="button" disabled={checking || !codeIn.trim()} onClick={() => apply(codeIn)} className={`${dark ? "btn-line" : "btn2"} !py-2 !px-gutter-md shrink-0`}>{ui.applyCode}</button></div></>}
      {below && <span className={`font-body text-body-sm ${bad}`}>{ui.codeMin.replace("{amount}", fmt(currency, rule!.min!))}</span>}<span role="alert" className={`font-body text-body-sm ${bad} empty:hidden`}>{codeMsg}</span></div>; };
  const F = ({ id, label, hint, type = "text", auto, wide, opt, pattern, title }: { id: string; label: string; hint?: string; type?: string; auto?: string; wide?: boolean; opt?: boolean; pattern?: string; title?: string }) => <div className={`flex flex-col gap-gutter-xs ${wide ? "sm:col-span-2" : ""}`}><label htmlFor={id} className="lbl">{label}</label><input id={id} name={id} type={type} autoComplete={auto} required={!opt} maxLength={200} placeholder={hint} pattern={pattern} title={title} className="field" />{title && <span className="font-body text-body-sm text-light-on-surface-variant">{title}</span>}</div>;
  const ring = (id: string) => `transition-[border-color,box-shadow] duration-500 ${flash === id ? "!border-light-error ring-2 ring-light-error" : ""}`;
  const fs = "card p-gutter-lg grid grid-cols-1 sm:grid-cols-2 gap-gutter-md min-w-0"; const lg = "font-headline text-headline-sm text-light-on-surface float-start w-full sm:col-span-2 border-b border-light-outline-variant pb-gutter-sm";
  // InitiateCheckout: once, when the checkout opens with something in the bag to order
  useEffect(() => { if (!ready || done || counted.current || !rows.length) return; counted.current = true; track("checkout", { value: total ?? sub ?? undefined, qty: rows.reduce((n, x) => n + x.qty * x.pack, 0), ids: rows.map((x) => x.id) }); }, [ready, done, rows.length]); // eslint-disable-line react-hooks/exhaustive-deps
  if (done) return <div className="wrap py-section"><div role="status" className="card p-gutter-xl text-center flex flex-col items-center gap-gutter-md"><Check className="w-14 h-14 p-3 rounded-full bg-light-secondary text-light-on-secondary" /><h1 className="d2">{ui.orderDone}</h1><p className="lead">{ui.orderNo}: <b dir="ltr">{done}</b></p><p className="lead">{doneManual ? ui.payCheck : ui.noPayment}</p><div className="flex flex-wrap justify-center gap-gutter-md"><Link className="btn-buy" href={`/${lang}/track?ref=${encodeURIComponent(done)}`}>{ui.trackOrder}</Link><Link className="btn2" href={`/${lang}`}>{ui.backHome}</Link></div></div></div>;
  const R = review ?? {}; const rc = cities.find((c) => c.name === R.city); const cityName = R.city === "__other" ? R.cityOther : rc?.label ?? R.city, areaName = R.area === "__other" ? R.areaOther : rc?.areas.find((a) => a.name === R.area)?.label ?? R.area;
  const box = "card p-gutter-lg flex flex-col gap-gutter-sm min-w-0", head = (title: string, to: string) => <div className="flex items-center justify-between gap-gutter-sm border-b border-light-outline-variant pb-gutter-sm"><h2 className="font-headline text-headline-sm">{title}</h2><button type="button" onClick={() => edit(to)} className="font-label text-label-md uppercase tracking-wider text-light-tertiary underline underline-offset-4 shrink-0">{ui.edit}</button></div>;
  return <>{review ? <Hero small kicker={ui.reviewKicker} title={ui.reviewTitle}><button type="button" onClick={() => edit("checkout")} className="btn-line !py-3">{ui.edit}</button></Hero> : <Hero small kicker={t.kicker} title={t.title}><Link href={`/${lang}/product`} className="btn-line !py-3">{ui.keepShopping}</Link></Hero>}
    {review && <div className="wrap py-gutter-xl lg:py-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
      <div className="lg:col-span-7 flex flex-col gap-gutter-lg min-w-0">
        <p className="font-body text-body-md text-light-on-surface-variant">{ui.reviewNote}</p>
        <section className={box}>{head(ui.yourItems, "bag")}{rows.map((r) => <div key={r.key} className="flex items-center gap-gutter-md py-gutter-xs"><div className="relative w-16 h-20 rounded-sm overflow-hidden shrink-0 bg-light-surface-container">{r.img && <Image src={r.img.src} alt="" fill sizes="64px" className="object-cover" />}</div><div className="flex-1 min-w-0"><div className="font-title text-title-md">{r.name}</div><span className="font-mono text-mono-sm text-light-tertiary">{[r.size, packName(ui, r.pack)].filter(Boolean).join(" · ")} × {r.qty}</span></div><span className="font-mono text-mono-sm shrink-0" dir="ltr">{$(r.price === null ? null : r.price * r.qty)}</span></div>)}</section>
        <section className={box}>{head(t.customer, "checkout")}<p className="font-body text-body-md">{R.fullName}</p><p className="font-body text-body-md" dir="ltr">{withCode(R.phone, R.phoneCc, dials)}</p>{R.waSame !== "on" && R.whatsapp && <p className="font-body text-body-md">{ui.waNumber}: <bdi dir="ltr">{withCode(R.whatsapp, R.whatsappCc, dials)}</bdi></p>}<p className="font-body text-body-md break-all" dir="ltr">{R.email}</p></section>
        <section className={box}>{head(t.address, "delivery")}<p className="font-body text-body-md">{R.address}</p><p className="font-body text-body-md">{[areaName, cityName, R.postalCode].filter(Boolean).map((x, i) => <span key={i}>{i > 0 && (i === 2 ? " " : document.documentElement.dir === "rtl" ? "، " : ", ")}<bdi>{x}</bdi></span>)}</p><p className="font-body text-body-md">{lands.find((l) => l.code === R.country)?.label}</p></section>
        {payments.length > 0 && <section className={box}>{head(t.payment, "payment")}<p className="font-body text-body-md">{payments.find((p) => String(p.id) === R.payment)?.name}</p>{manual && shotUrl ? <div className="flex items-center gap-gutter-md"><img src={shotUrl} alt={ui.payShot} className="w-16 h-20 object-cover rounded-sm border border-light-outline-variant shrink-0" /><div className="flex flex-col gap-1"><span className="font-body text-body-md inline-flex items-center gap-gutter-xs"><Check size={16} className="text-light-tertiary" />{ui.payShotAdded}</span><span className="font-body text-body-sm text-light-on-surface-variant">{ui.payCheck}</span></div></div> : <p className="font-body text-body-sm text-light-on-surface-variant">{ui.noPayment}</p>}</section>}
      </div>
      <aside className="lg:col-span-5 bg-light-primary text-light-on-primary rounded-lg p-gutter-xl flex flex-col gap-gutter-lg border border-light-secondary min-w-0 lg:sticky lg:top-28">
        <h2 className="font-headline text-headline-md border-b border-soft-botanical-green pb-gutter-sm">{ui.summary}</h2>
        {codeBox("code2", true)}
        {sums}
        <button type="button" onClick={place} disabled={busy || blocked} className="btn3 w-full py-4">{busy ? ui.placing : ui.placeOrder}</button>
        <span role="alert" className="font-body text-body-sm text-light-secondary text-center empty:hidden">{err}</span>
        <button type="button" onClick={() => edit("checkout")} className="btn-line w-full">{ui.edit}</button>
        <div className="border-t border-light-outline pt-gutter-md flex flex-col gap-gutter-xs font-body text-body-sm"><span>{t.footNote}</span><span className="font-mono text-mono-sm text-light-secondary">{t.support}</span></div>
      </aside></div>}
    <div className={`wrap py-gutter-xl lg:py-section flex-col gap-section ${review ? "hidden" : "flex"}`}>
    <section id="bag" className="scroll-mt-28 flex flex-col gap-gutter-xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-8 flex flex-col gap-gutter-md">
          {ready && !rows.length && <div className="flex flex-col gap-gutter-md"><p className="card border-dashed p-gutter-xl text-center font-headline text-headline-sm">{ui.emptyCart}</p>{(() => { const pick = products.find((x) => x.inStock && x.price != null && x.stock !== 0); return pick ? <Link href={pick.href} className="group card p-gutter-md flex items-center gap-gutter-lg hover:border-light-secondary transition-colors">{pick.img && <span className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 overflow-hidden rounded-sm"><Image src={pick.img.src} alt={pick.img.alt} fill sizes="96px" className="object-cover" /></span>}<span className="flex-1 min-w-0 flex flex-col gap-1"><span className="kick">{ui.emptyPick}</span><span className="font-headline text-headline-sm">{pick.name}</span>{pick.size && <span className="font-body text-body-sm text-light-on-surface-variant">{pick.size}</span>}<span className="font-mono text-mono-sm tabular-nums">{fmt(currency, pick.price!)}</span></span><span className="hidden sm:inline-flex btn-buy !px-5 !py-2.5">{ui.viewProduct}</span></Link> : null; })()}</div>}
          {all.map((r, i) => { const none = fit[i] === 0; return <div key={r.key} aria-disabled={none || undefined} className={`card p-gutter-lg flex flex-wrap sm:flex-nowrap items-center gap-gutter-lg ${none ? "bg-light-surface-container-low" : ""}`}><div className={`relative w-24 h-28 rounded-sm overflow-hidden shrink-0 ${none ? "grayscale opacity-60" : ""}`}>{r.img && <Image src={r.img.src} alt={r.img.alt} fill sizes="96px" className="object-cover" />}{none && <span className="absolute inset-x-0 bottom-0 bg-light-error text-light-on-error text-center font-label text-label-sm uppercase tracking-wider py-0.5">{ui.outOfStock}</span>}</div><div className="flex-1 min-w-40 flex flex-col gap-gutter-xs"><Link href={r.href} className="font-headline text-headline-sm hover:text-light-tertiary">{r.name}</Link><span className="font-mono text-mono-sm text-light-tertiary">{[r.size, packName(ui, r.pack)].filter(Boolean).join(" · ")}</span><span className="font-mono text-mono-sm text-light-on-surface-variant">{r.pack > 1 ? ui.packPrice : ui.unitPrice}: {$(r.price)}</span>{none ? <span className="text-body-sm text-light-error font-semibold">{!r.inStock || !r.stock ? ui.outOfStock : ui.fewLeft.replace("{n}", String(r.stock))} · {ui.notInOrder}</span> : lowered.includes(r.key) && r.stock !== null && <span role="status" className="text-body-sm text-light-error">{ui.qtyLowered.replace("{n}", String(r.stock))}</span>}</div><div className="flex flex-col items-start sm:items-end gap-gutter-sm">{!none && <Qty value={r.qty} max={r.stock === null ? 99 : Math.max(1, Math.floor((r.stock - (want.get(r.id) ?? 0) + fit[i] * r.pack) / r.pack))} onChange={(q) => set(r.id, r.pack, q)} />}<button type="button" onClick={() => set(r.id, r.pack, 0)} className="inline-flex items-center gap-gutter-xs font-label text-label-sm uppercase tracking-wider text-light-tertiary"><Trash2 size={14} />{ui.remove}</button></div></div>; })}
        </div>
        {rows.length > 0 && <div className="lg:col-span-4 card p-gutter-lg flex flex-col gap-gutter-md"><h2 className="font-headline text-headline-sm border-b border-light-outline-variant pb-gutter-sm">{ui.totals}</h2>{codeBox("code", false)}{sums}<button type="button" onClick={proceed} className="btn-buy w-full">{ui.toCheckout}</button></div>}
      </div>
    </section>
    {rows.length > 0 && <section id="checkout" className="scroll-mt-24 pt-gutter-xl border-t border-light-outline-variant flex flex-col gap-gutter-xl">
      <div className="w-full max-w-3xl mx-auto flex flex-col gap-gutter-xs"><span className="kick">{t.coKicker}</span><h2 className="d2">{t.coTitle}</h2></div>
      <form ref={formRef} noValidate className="w-full max-w-3xl mx-auto flex flex-col gap-gutter-xl" onInput={(e) => recheck(e.target)} onChange={(e) => recheck(e.target)} onSubmit={async (e) => { e.preventDefault(); if (busy) return;
          const bad = [...e.currentTarget.elements].filter(wrong); e.currentTarget.querySelectorAll("[aria-invalid]").forEach((x) => x.removeAttribute("aria-invalid")); bad.forEach((x) => x.setAttribute("aria-invalid", "true"));
          if (bad.length) { setErr(ui.fixFields); const s = firstGap(); if (s) point(s); else glide(bad[0], "center"); bad[0].focus({ preventScroll: true }); return; }
          setErr(""); setReview(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>); history.pushState(null, "", "#review"); scrollTo(0, 0); }}>
        <div className="flex flex-col gap-gutter-xl min-w-0">
          <fieldset id="customer" className={`${fs} ${ring("customer")} scroll-mt-28`}><legend className={lg}>{t.customer}</legend>{F({ id: "fullName", label: ui.fullName, hint: ui.nameHint, auto: "name" })}{F({ id: "email", label: ui.email, hint: "you@example.com", type: "email", auto: "email" })}<PhoneField key={me ? "me" : "new"} id="phone" label={ui.phoneNo} dials={dials} def={me?.phoneCc || "PK"} ui={ui} /><label className="sm:col-span-2 flex items-start gap-gutter-sm font-body text-body-md cursor-pointer"><input type="checkbox" name="waSame" checked={waSame} onChange={(e) => setWaSame(e.target.checked)} className="w-5 h-5 mt-0.5 shrink-0 accent-light-primary" />{ui.waSame}</label>{!waSame && <PhoneField key={me ? "me" : "new"} id="whatsapp" label={ui.waNumber} dials={dials} def={me?.whatsappCc || "PK"} ui={ui} />}</fieldset>
          <fieldset id="delivery" className={`${fs} ${ring("delivery")} scroll-mt-28`}><legend className={lg}>{t.address}</legend><div className="flex flex-col gap-gutter-xs sm:col-span-2"><label htmlFor="country" className="lbl">{ui.country}</label><select id="country" name="country" required autoComplete="country" value={land} onChange={(e) => { setLand(e.target.value); setCity(""); setArea(""); }} className="field">{lands.length !== 1 && <option value="">{ui.countryPick}</option>}{lands.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}</select></div>{cities.length ? <div className="flex flex-col gap-gutter-xs"><label htmlFor="city" className="lbl">{ui.city}</label><select id="city" name="city" required autoComplete="off" value={city} onChange={(e) => { setCity(e.target.value); setArea(""); }} className="field"><option value="">{ui.cityPick}</option>{cities.map((c) => <option key={c.name} value={c.name}>{c.label}</option>)}<option value="__other">{ui.cityOther}</option></select></div> : <input type="hidden" name="city" value="__other" />}{(city === "__other" || !cities.length) && F({ id: "cityOther", label: ui.cityName, hint: ui.cityHint, auto: "address-level2" })}{(city || !cities.length) && !areaList.length ? F({ id: "area", label: ui.area, hint: ui.areaHint, auto: "address-level3" }) : <div className="flex flex-col gap-gutter-xs"><label htmlFor="area" className="lbl">{ui.area}</label><select id="area" name="area" required disabled={!city} autoComplete="off" value={area} onChange={(e) => setArea(e.target.value)} className="field disabled:opacity-60"><option value="">{city ? ui.areaPick : ui.areaCityFirst}</option>{areaList.map((a) => <option key={a.name} value={a.name}>{a.label}</option>)}<option value="__other">{ui.areaOther}</option></select></div>}{areaList.length > 0 && area === "__other" && F({ id: "areaOther", label: ui.areaName, hint: ui.areaHint, auto: "address-level3" })}{F({ id: "address", label: ui.street, hint: ui.streetHint, auto: "street-address", wide: true })}{F({ id: "postalCode", label: ui.postal, hint: ui.postalHint, auto: "postal-code" })}<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="sm:col-span-2 text-body-sm underline text-light-on-surface-variant">© {ui.areaCredit}</a><label className="sm:col-span-2 flex items-start gap-gutter-sm font-body text-body-md cursor-pointer"><input type="checkbox" checked={keep} onChange={(e) => remember(e.target.checked)} className="w-5 h-5 mt-0.5 shrink-0 accent-light-primary" /><span className="flex flex-col gap-1"><span>{ui.saveMe}</span><span className="font-body text-body-sm text-light-on-surface-variant">{ui.saveMeHelp}</span></span></label></fieldset>
          <fieldset id="payment" className={`scroll-mt-28 card p-gutter-lg flex flex-col gap-gutter-sm min-w-0 ${ring("payment")}`}><legend className={lg}>{t.payment}</legend>{payments.map((p) => { const on = String(p.id) === payId; return <div key={p.id} className={`rounded-sm border bg-light-surface ${on ? "border-light-secondary ring-1 ring-light-secondary" : "border-light-outline-variant"}`}><label className="flex items-center gap-gutter-md p-gutter-md cursor-pointer font-body text-body-md"><input type="radio" name="payment" value={p.id} checked={on} onChange={() => { setPayId(String(p.id)); setShot(null); setShotUrl(""); setShotErr(""); }} className="accent-light-primary" />{p.name}</label>
            {on && p.manual && <div className="border-t border-light-outline-variant p-gutter-md flex flex-col gap-gutter-md">
              <p className="font-body text-body-md">{ui.payTo.replace("{amount}", known && total !== null ? fmt(currency, total) : ui.tbd)}</p>
              <dl className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-x-gutter-md gap-y-gutter-xs font-body text-body-md">{([["bank", ui.payBank, p.bank], ["title", ui.payTitle, p.title], ["account", ui.payAccount, p.account], ["iban", ui.payIban, p.iban]] as const).filter(([, , v]) => v).map(([k, l, v]) => <div key={k} className="contents"><dt className="text-light-on-surface-variant">{l}</dt><dd className="flex items-center gap-gutter-sm min-w-0"><bdi dir="ltr" className={`${k === "account" || k === "iban" ? "font-mono text-mono-sm tracking-wider" : ""} break-all`}>{v}</bdi>{(k === "account" || k === "iban") && <button type="button" onClick={() => copy(`${p.id}-${k}`, v.replace(/\s/g, ""))} aria-label={`${ui.copy}: ${l}`} className="inline-flex items-center gap-1 shrink-0 rounded-full border border-light-outline-variant px-2 py-0.5 font-label text-label-sm hover:border-light-secondary">{copied === `${p.id}-${k}` ? <Check size={12} /> : <Copy size={12} />}{copied === `${p.id}-${k}` ? ui.copied : ui.copy}</button>}</dd></div>)}</dl>
              {p.note && <p className="font-body text-body-sm text-light-on-surface-variant whitespace-pre-line">{p.note}</p>}
              <div className="flex flex-col gap-gutter-xs"><label htmlFor="proof" className="lbl">{ui.payShot}</label><input id="proof" type="file" accept="image/*" required onChange={(e) => pick(e.currentTarget)} className="field file:me-gutter-md file:rounded-full file:border-0 file:bg-light-secondary file:text-light-on-secondary file:px-gutter-md file:py-1.5 file:font-label file:text-label-md" /><span className="font-body text-body-sm text-light-on-surface-variant">{ui.payShotHelp}</span>{shotUrl && <img src={shotUrl} alt={ui.payShot} className="w-28 max-h-48 object-contain rounded-sm border border-light-outline-variant bg-light-surface-container" />}<span role="alert" className="font-body text-body-sm text-light-error empty:hidden">{shotErr}</span></div>
            </div>}</div>; })}{!manual && <p className="font-body text-body-sm text-light-on-surface-variant">{ui.noPayment}</p>}</fieldset>
        </div>
        <div className="flex flex-col gap-gutter-sm">
          <button ref={goRef} disabled={blocked} className="btn-buy w-full py-4">{ui.reviewOrder}</button>
          <span role="alert" className="font-body text-body-sm text-light-error text-center empty:hidden">{review ? "" : err}</span>
          <div className="flex flex-col gap-gutter-xs font-body text-body-sm text-light-on-surface-variant text-center"><span>{t.footNote}</span><span>{t.support}</span></div>
        </div>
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
