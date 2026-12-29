"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search } from "lucide-react";
// A phone number with a searchable list of country calling codes (flag, country, +code) in front of it.
// mirror: shows this other number instead, and cannot be typed in ("Same as my mobile number").
// The chosen country goes with the form as <id>Cc (like "PK"); the number as <id>.
export type DialOpt = { code: string; dial: string; flag: string; label: string; alt: string }; // alt: the English name, so either can be searched
const PK = "\\s*((\\+\\s*92|0092|92|0)?[\\s\\-]*3\\d{2}[\\s\\-]*\\d{3}[\\s\\-]*\\d{4}|(\\+|00)[\\d\\s\\-]{8,20})\\s*";
const ANY = "\\s*(\\+|00)?[\\d\\s\\-().]{6,20}\\s*";
// What the customer sees on the review screen: the number with its country code.
export function withCode(n: string, cc: string | undefined, dials: DialOpt[]) {
  const v = (n ?? "").trim(), d = dials.find((x) => x.code === cc); if (!v || !d || /^(\+|00)/.test(v)) return v;
  return d.dial === "92" && /^0/.test(v) ? v : `+${d.dial} ${v.replace(/^0+/, "")}`;
}
export function PhoneField({ id, label, dials, def, ui, wide = true, opt = false, mirror, onCc }: { id: string; label: string; dials: DialOpt[]; def: string; ui: Record<string, string>; wide?: boolean; opt?: boolean; mirror?: { n: string; cc: string }; onCc?: (cc: string) => void }) {
  const [own, setCc] = useState(dials.some((d) => d.code === def) ? def : dials[0]?.code ?? ""); const [open, setOpen] = useState(false); const [q, setQ] = useState(""); const [at, setAt] = useState(0);
  const box = useRef<HTMLDivElement>(null), pop = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null), list = useRef<HTMLUListElement>(null), lid = useId();
  const cc = mirror?.cc ?? own; useEffect(() => onCc?.(own), [own]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = dials.find((d) => d.code === cc); const pk = cur?.dial === "92";
  const needle = q.trim().toLowerCase().replace(/^\+/, ""); const shown = !needle ? dials : dials.filter((d) => d.label.toLowerCase().includes(needle) || d.alt.toLowerCase().includes(needle) || d.code.toLowerCase() === needle || d.dial.startsWith(needle.replace(/\D/g, "") || "x"));
  useEffect(() => { if (!open) return; const f = (e: MouseEvent) => { const t = e.target as Node; if (!box.current?.contains(t) && !pop.current?.contains(t)) setOpen(false); }; document.addEventListener("mousedown", f); return () => document.removeEventListener("mousedown", f); }, [open]);
  // The list is drawn on top of the whole page (not inside the form), so the next card, like Delivery Address, can never cover it.
  // It sits under the field, or above it when there is no room below, and follows the field when the page scrolls.
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number; width: number; max: number } | null>(null);
  useLayoutEffect(() => {
    if (!open) { setPos(null); return; }
    const place = () => { const r = box.current?.getBoundingClientRect(); if (!r) return; const vw = innerWidth, vh = innerHeight, gap = 4;
      const width = Math.min(vw >= 640 ? 384 : r.width, r.width, vw - 16), left = Math.max(8, Math.min(r.left, vw - width - 8));
      const below = vh - r.bottom - gap - 8, above = r.top - gap - 8, up = below < 260 && above > below;
      setPos(up ? { bottom: vh - r.top + gap, left, width, max: above } : { top: r.bottom + gap, left, width, max: below }); };
    place(); addEventListener("resize", place); addEventListener("scroll", place, true);
    return () => { removeEventListener("resize", place); removeEventListener("scroll", place, true); };
  }, [open]);
  useEffect(() => { if (open) list.current?.querySelector(`[data-i="${at}"]`)?.scrollIntoView({ block: "nearest" }); }, [at, open]);
  const pick = (d: DialOpt) => { setCc(d.code); setOpen(false); setQ(""); document.getElementById(id)?.focus(); };
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setAt((i) => Math.min(i + 1, shown.length - 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setAt((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); if (shown[at]) pick(shown[at]); } else if (e.key === "Escape") { e.preventDefault(); setOpen(false); btn.current?.focus(); }
  };
  return <div className={`flex flex-col gap-gutter-xs ${wide ? "sm:col-span-2" : ""}`}>
    <label htmlFor={id} className="lbl">{label}{opt && ` ${ui.optional}`}</label>
    <div ref={box} className="relative flex gap-gutter-xs" dir="ltr">
      <input type="hidden" name={`${id}Cc`} value={cc} />
      <button ref={btn} type="button" disabled={!!mirror} aria-haspopup="listbox" aria-expanded={open} aria-label={`${ui.dialCode}: ${cur ? `${cur.label} +${cur.dial}` : ""}`} onClick={() => { setOpen((o) => !o); setQ(""); setAt(Math.max(0, dials.findIndex((d) => d.code === cc))); }} className="field !w-auto shrink-0 inline-flex items-center gap-1.5 !px-3 disabled:opacity-60">
        <span aria-hidden className="text-lg leading-none">{cur?.flag}</span><span className="font-mono text-mono-sm">+{cur?.dial}</span><ChevronDown size={16} aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <input id={id} name={id} type="tel" inputMode="tel" autoComplete="tel-national" required={!opt} {...(mirror ? { value: mirror.n, readOnly: true } : {})} maxLength={40} placeholder={pk ? "0300 1234567" : ui.phoneLocal} pattern={pk ? PK : ANY} title={ui.phoneWrong} className={`field flex-1 min-w-0 ${mirror ? "opacity-70" : ""}`} />
      {open && pos && createPortal(<div ref={pop} dir="ltr" data-lenis-prevent style={{ position: "fixed", top: pos.top, bottom: pos.bottom, left: pos.left, width: pos.width, maxHeight: Math.max(160, pos.max) }} className="z-[70] card p-gutter-xs shadow-lg bg-light-surface flex flex-col gap-gutter-xs">
        <div className="relative"><Search size={16} aria-hidden className="absolute start-3 top-1/2 -translate-y-1/2 text-light-outline" /><input autoFocus type="search" value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} onKeyDown={keys} placeholder={ui.dialSearch} aria-label={ui.dialSearch} aria-controls={lid} aria-activedescendant={shown[at] ? `${lid}-${shown[at].code}` : undefined} dir="auto" className="field !ps-9 !py-2" /></div>
        <ul ref={list} id={lid} role="listbox" aria-label={ui.dialCode} className="max-h-64 min-h-0 overflow-auto overscroll-contain">{shown.length ? shown.map((d, i) => <li key={d.code} id={`${lid}-${d.code}`} data-i={i} role="option" aria-selected={d.code === cc} onMouseEnter={() => setAt(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(d)} className={`flex items-center gap-gutter-sm px-gutter-sm py-1.5 rounded-sm cursor-pointer font-body text-body-md ${i === at ? "bg-light-surface-container" : ""} ${d.code === cc ? "font-semibold" : ""}`}><span aria-hidden className="text-lg leading-none">{d.flag}</span><span className="flex-1 min-w-0 truncate" dir="auto">{d.label}</span><span className="font-mono text-mono-sm text-light-on-surface-variant">+{d.dial}</span></li>) : <li className="px-gutter-sm py-2 font-body text-body-sm text-light-on-surface-variant">{ui.dialNone}</li>}</ul>
      </div>, document.body)}
    </div>
    <span className="font-body text-body-sm text-light-on-surface-variant">{ui.phoneWrong}</span>
  </div>;
}
