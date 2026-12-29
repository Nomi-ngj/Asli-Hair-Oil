"use client";
import { useRef, useState } from "react"; import Image from "next/image"; 
import { Check, ShoppingBag, X } from "lucide-react";
import { useSite, fmt, packName, Qty, BuyNow, useLeft, fitPack, Few } from "./cart"; import { MorphButton } from "./morph-button"; import { flyToCart } from "./fly"; import { bestPack, costOf, type Pack } from "@/lib/packs"; import { OffTag, WasPrice } from "./off-tag";
type P = { id: number; name: string; size: string; tagline: string; pic: { src: string; alt: string } | null; packs: Pack[]; currency: string; stock: number | null; low: number };
// "Add to Cart" on the shop listing. One way to buy: added at once. Bundle packs: a window to choose the pack first.
// With Add to Cart switched off in admin, the same button says Buy Now and goes to the checkout.
export function QuickCheckout(p: P) {
  const { add, ui, canAdd } = useSite(); const box = useRef<HTMLDialogElement>(null);
  const s = useLeft(p.id, p.stock, true); const fits = (n: number) => s.left == null || n <= s.left; const best = bestPack(p.packs.filter((x) => s.total == null || x.n <= s.total));
  const [chosen, setPack] = useState(1); const pack = fitPack(p.packs, chosen, fits); const can = !s.out && fits(pack); const [done, setDone] = useState(false); const [added, setAdded] = useState(false); const [q, setQ] = useState(1); const single = p.packs.find((x) => x.n === 1)?.price ?? 0; const cur = p.packs.find((x) => x.n === pack);
  const max = s.left == null ? 99 : Math.max(1, Math.floor(s.left / pack)); const qty = Math.min(q, max);
  if (!p.packs.length) return null;
  return <>
    {p.packs.length > 1 ? <button type="button" disabled={s.out || (canAdd && s.left === 0)} className="btn-buy !py-3 w-full" onClick={() => { setDone(false); box.current?.showModal(); }}>{canAdd && <ShoppingBag size={18} />}{canAdd ? ui.addToCart : ui.buyNow}</button>
    : !canAdd ? (s.out ? <button type="button" disabled className="btn-buy !py-3 w-full">{ui.outOfStock}</button> : <BuyNow className="btn-buy !py-3 w-full" onBuy={() => { if (s.left !== 0) add(p.id, 1, 1, s.total, single); }} />)
    : <><MorphButton center disabled={!can} className="btn-buy !py-3 w-full" label={ui.addToCart} onPress={(b) => { if (add(p.id, 1, 1, s.total, p.packs.find((x) => x.n === 1)?.price) > 0) { flyToCart(b); setAdded(true); setTimeout(() => setAdded(false), 2000); } }} done={<><Check size={18} />{ui.added}</>}><ShoppingBag size={18} />{ui.addToCart}</MorphButton><span role="status" className="sr-only">{added ? ui.added : ""}</span></>}
    {p.packs.length > 1 && <span role="status" className="sr-only">{done ? ui.added : ""}</span>}
    {p.packs.length > 1 && <dialog ref={box} aria-labelledby={`qb-${p.id}`} onClick={(e) => e.target === box.current && box.current?.close()} className="m-auto w-[calc(100%-2rem)] max-w-4xl max-h-[calc(100dvh-2rem)] rounded-md bg-light-surface text-light-on-surface p-0 shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm">
      <div className="grid grid-cols-1 md:grid-cols-5">
        <div className="relative md:col-span-2 aspect-[4/3] md:aspect-auto md:min-h-full bg-light-surface-container">{p.pic && <Image src={p.pic.src} alt={p.pic.alt} fill sizes="(min-width:768px) 40vw, 100vw" className="object-cover" />}<span className="absolute top-gutter-md start-gutter-md chip">{p.size}</span></div>
        <div className="md:col-span-3 p-gutter-lg sm:p-gutter-xl md:p-12 flex flex-col gap-gutter-lg">
          <div className="flex items-start justify-between gap-gutter-md"><div className="flex flex-col gap-gutter-sm"><span className="kick">{ui.choosePack}</span><h2 id={`qb-${p.id}`} className="font-headline text-headline-md">{p.name}</h2>{p.tagline && <p className="font-body text-body-md text-light-on-surface-variant">{p.tagline}</p>}</div><button type="button" aria-label={ui.close} onClick={() => box.current?.close()} className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center hover:bg-light-surface-container"><X size={20} /></button></div>
          <fieldset className="flex flex-col gap-gutter-md pt-3"><legend className="sr-only">{ui.choosePack}</legend>{p.packs.map((x) => { const on = x.n === pack, off = !fits(x.n); return <label key={x.n} className={`relative flex items-center gap-gutter-md rounded-md border px-gutter-lg py-gutter-md transition-colors ${off ? "opacity-40 cursor-not-allowed" : "cursor-pointer"} focus-within:ring-2 focus-within:ring-light-secondary ${on ? "border-light-primary bg-light-surface-container-low ring-1 ring-light-primary" : "border-light-outline-variant hover:border-light-secondary"}`}>
            <input type="radio" name={`qb-pack-${p.id}`} value={x.n} checked={on} disabled={off} onChange={() => { setPack(x.n); setDone(false); }} className="sr-only" />
            <span className={`w-5 h-5 shrink-0 rounded-full border flex items-center justify-center ${on ? "bg-light-primary border-light-primary text-light-on-primary" : "border-light-outline"}`}>{on && <Check size={14} />}</span>
            <span className="flex-1 min-w-0 flex flex-col"><span className="font-title text-title-md">{packName(ui, x.n)}</span><span className="font-body text-body-sm text-light-on-surface-variant">{x.n > 1 ? ui.perBottle.replace("{amount}", fmt(p.currency, Math.round(x.price / x.n))) : p.size}</span></span>
            <span className="flex flex-col items-end gap-1 shrink-0"><span className="flex flex-wrap items-baseline justify-end gap-x-2"><WasPrice pack={x} single={single} currency={p.currency} /><span className="font-mono text-mono-sm font-semibold tabular-nums">{fmt(p.currency, x.price)}</span></span><OffTag pack={x} single={single} currency={p.currency} /></span>
            {best?.n === x.n && <span className="absolute -top-2.5 end-gutter-md rounded-full bg-light-primary text-light-on-primary px-2.5 py-0.5 font-label text-label-sm uppercase tracking-wider">{ui.bestValue}</span>}</label>; })}</fieldset>
          <div className="flex items-center justify-between gap-gutter-md"><span className="lbl uppercase tracking-wider">{ui.quantity}</span><Qty value={qty} max={max} onChange={(n) => { setQ(n); setDone(false); }} /></div>
          <Few s={s} low={p.low} className="text-light-error" />
          <div className="flex items-baseline justify-between gap-gutter-md border-t border-light-outline-variant pt-gutter-lg"><span className="lbl uppercase tracking-wider">{ui.total}</span><span className="price tabular-nums">{cur ? fmt(p.currency, costOf(pack, qty, cur.price, p.packs)) : ""}</span></div>
          <div className="flex flex-col gap-gutter-sm">{!canAdd ? !s.out && <BuyNow className="btn-buy w-full py-4" onBuy={() => { if (can) add(p.id, pack, qty, s.total, cur?.price); }} /> : <MorphButton center disabled={!can} className="btn-buy w-full py-4" label={ui.addToCart} onPress={(b) => { if (add(p.id, pack, qty, s.total, cur?.price) > 0) { setDone(true); flyToCart(b); box.current?.close(); } }} done={<><Check size={18} />{ui.added}</>}><ShoppingBag size={18} />{ui.addToCart}</MorphButton>}</div>
          <ul className="flex flex-col gap-gutter-sm font-body text-body-sm text-light-on-surface-variant">{[ui.trust1, ui.trust2].filter(Boolean).map((t) => <li key={t} className="flex items-center gap-2"><Check size={14} className="text-light-secondary shrink-0" />{t}</li>)}</ul>
        </div></div></dialog>}
  </>;
}
