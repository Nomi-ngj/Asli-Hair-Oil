"use client";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
// A phone number with a searchable list of country calling codes (flag, country, +code) in front of it.
// The chosen country goes with the form as <id>Cc (like "PK"); the number as <id>.
export type DialOpt = { code: string; dial: string; flag: string; label: string; alt: string }; // alt: the English name, so either can be searched
const PK = "\\s*((\\+\\s*92|0092|92|0)?[\\s\\-]*3\\d{2}[\\s\\-]*\\d{3}[\\s\\-]*\\d{4}|(\\+|00)[\\d\\s\\-]{8,20})\\s*";
const ANY = "\\s*(\\+|00)?[\\d\\s\\-().]{6,20}\\s*";
// What the customer sees on the review screen: the number with its country code.
export function withCode(n: string, cc: string | undefined, dials: DialOpt[]) {
  const v = (n ?? "").trim(), d = dials.find((x) => x.code === cc); if (!v || !d || /^(\+|00)/.test(v)) return v;
  return d.dial === "92" && /^0/.test(v) ? v : `+${d.dial} ${v.replace(/^0+/, "")}`;
}
export function PhoneField({ id, label, dials, def, ui, wide = true }: { id: string; label: string; dials: DialOpt[]; def: string; ui: Record<string, string>; wide?: boolean }) {
  const [cc, setCc] = useState(dials.some((d) => d.code === def) ? def : dials[0]?.code ?? ""); const [open, setOpen] = useState(false); const [q, setQ] = useState(""); const [at, setAt] = useState(0);
  const box = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null), list = useRef<HTMLUListElement>(null), lid = useId();
  const cur = dials.find((d) => d.code === cc); const pk = cur?.dial === "92";
  const needle = q.trim().toLowerCase().replace(/^\+/, ""); const shown = !needle ? dials : dials.filter((d) => d.label.toLowerCase().includes(needle) || d.alt.toLowerCase().includes(needle) || d.code.toLowerCase() === needle || d.dial.startsWith(needle.replace(/\D/g, "") || "x"));
  useEffect(() => { if (!open) return; const f = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }; document.addEventListener("mousedown", f); return () => document.removeEventListener("mousedown", f); }, [open]);
  useEffect(() => { if (open) list.current?.querySelector(`[data-i="${at}"]`)?.scrollIntoView({ block: "nearest" }); }, [at, open]);
  const pick = (d: DialOpt) => { setCc(d.code); setOpen(false); setQ(""); document.getElementById(id)?.focus(); };
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setAt((i) => Math.min(i + 1, shown.length - 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setAt((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); if (shown[at]) pick(shown[at]); } else if (e.key === "Escape") { e.preventDefault(); setOpen(false); btn.current?.focus(); }
  };
  return <div className={`flex flex-col gap-gutter-xs ${wide ? "sm:col-span-2" : ""}`}>
    <label htmlFor={id} className="lbl">{label}</label>
    <div ref={box} className="relative flex gap-gutter-xs" dir="ltr">
      <input type="hidden" name={`${id}Cc`} value={cc} />
      <button ref={btn} type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={`${ui.dialCode}: ${cur ? `${cur.label} +${cur.dial}` : ""}`} onClick={() => { setOpen((o) => !o); setQ(""); setAt(Math.max(0, dials.findIndex((d) => d.code === cc))); }} className="field !w-auto shrink-0 inline-flex items-center gap-1.5 !px-3">
        <span aria-hidden className="text-lg leading-none">{cur?.flag}</span><span className="font-mono text-mono-sm">+{cur?.dial}</span><ChevronDown size={16} aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <input id={id} name={id} type="tel" inputMode="tel" autoComplete="tel-national" required maxLength={40} placeholder={pk ? "0300 1234567" : ui.phoneLocal} pattern={pk ? PK : ANY} title={ui.phoneWrong} className="field flex-1 min-w-0" />
      {open && <div className="absolute z-30 top-full mt-1 start-0 w-full sm:w-96 max-w-full card p-gutter-xs shadow-lg bg-light-surface flex flex-col gap-gutter-xs">
        <div className="relative"><Search size={16} aria-hidden className="absolute start-3 top-1/2 -translate-y-1/2 text-light-outline" /><input autoFocus type="search" value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} onKeyDown={keys} placeholder={ui.dialSearch} aria-label={ui.dialSearch} aria-controls={lid} aria-activedescendant={shown[at] ? `${lid}-${shown[at].code}` : undefined} dir="auto" className="field !ps-9 !py-2" /></div>
        <ul ref={list} id={lid} role="listbox" aria-label={ui.dialCode} className="max-h-64 overflow-auto">{shown.length ? shown.map((d, i) => <li key={d.code} id={`${lid}-${d.code}`} data-i={i} role="option" aria-selected={d.code === cc} onMouseEnter={() => setAt(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(d)} className={`flex items-center gap-gutter-sm px-gutter-sm py-1.5 rounded-sm cursor-pointer font-body text-body-md ${i === at ? "bg-light-surface-container" : ""} ${d.code === cc ? "font-semibold" : ""}`}><span aria-hidden className="text-lg leading-none">{d.flag}</span><span className="flex-1 min-w-0 truncate" dir="auto">{d.label}</span><span className="font-mono text-mono-sm text-light-on-surface-variant">+{d.dial}</span></li>) : <li className="px-gutter-sm py-2 font-body text-body-sm text-light-on-surface-variant">{ui.dialNone}</li>}</ul>
      </div>}
    </div>
    <span className="font-body text-body-sm text-light-on-surface-variant">{ui.phoneWrong}</span>
  </div>;
}
