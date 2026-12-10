"use client";
import { useEffect, useRef, useState } from "react"; import Link from "next/link";
import { Check, Clock, Copy, ExternalLink, PackageCheck, RefreshCw, Search, TriangleAlert, Upload, Wallet, X } from "lucide-react";
import { useSite, fmt, packName, okShot, shotData } from "./cart"; import { newProof, trackOrder, type Tracked } from "@/app/[lang]/actions"; import { KEY, STEPS } from "@/lib/orders"; import { Fireworks } from "./fireworks"; import { PAY_KEY } from "@/lib/pay";
// Times are saved in UTC and shown in Pakistan time.
const when = (s: string, lang: string) => { const d = new Date(s.replace(" ", "T") + "Z"); return isNaN(+d) ? s : d.toLocaleString(lang === "ur" ? "ur-PK" : "en-PK", { timeZone: "Asia/Karachi", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }); };
// The order number and phone are kept in the address (?ref=...&phone=...), so a reload or a shared link opens the order again.
const keep = (lang: string, ref: string, phone: string) => { const q = ref && phone ? `?${new URLSearchParams({ ref, phone })}` : ""; history.replaceState(history.state, "", `/${lang}/track${q}`); };
export function TrackOrder({ t, start, startPhone = "", currency }: { t: Record<string, string>; start: string; startPhone?: string; currency: string }) {
  const { ui, lang } = useSite(); const [o, setO] = useState<Tracked | null>(null); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [copied, setCopied] = useState(false);
  // payment by transfer: a new screenshot when the first one was not accepted
  const [phone, setPhone] = useState(""); const [upBusy, setUpBusy] = useState(false); const [upErr, setUpErr] = useState(""); const [sent, setSent] = useState(false);
  const [refreshing, setRefreshing] = useState(false); const [refreshErr, setRefreshErr] = useState(""); const auto = useRef(false); const top = useRef<HTMLElement>(null); const [jump, setJump] = useState(0); const [party, setParty] = useState("");
  // Looks up the order. quiet: a refresh of the order already shown, which stays on screen if the lookup fails.
  const look = async (ref: string, ph: string, quiet = false) => { try { const r = await trackOrder(ref, ph); if (r.order) { setO(r.order); setPhone(ph); keep(lang, r.order.ref, ph); if (!quiet) { setSent(false); setUpErr(""); setJump((n) => n + 1); } return ""; } return r.error === "many" ? (r.wait ? t.tooManyWait.replace("{n}", String(Math.ceil(r.wait / 60))) : ui.tooMany) : t.notFound; } catch { return ui.formError; } };
  useEffect(() => { if (auto.current || !start || !startPhone) return; auto.current = true; setBusy(true); look(start, startPhone).then((e) => { setErr(e); setBusy(false); }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // after a search, the result (with any payment notice) is brought into view
  useEffect(() => { if (jump) top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [jump]);
  // A delivered order gets a short fireworks show each time it is opened or the page is reloaded,
  // and when the Refresh button finds that it has just been delivered.
  useEffect(() => { if (o?.status !== "delivered") return; setParty(o.ref); const id = setTimeout(() => setParty(""), 7000); return () => clearTimeout(id); }, [o?.status, o?.ref]);
  const refresh = async () => { if (!o || refreshing) return; setRefreshing(true); setRefreshErr(""); setRefreshErr(await look(o.ref, phone, true)); setRefreshing(false); };
  const upload = async (form: HTMLFormElement) => { const f = (form.elements.namedItem("proof") as HTMLInputElement | null)?.files?.[0]; if (!o || upBusy) return; if (!okShot(f)) { setUpErr(ui.payShotBad); return; } setUpBusy(true); setUpErr("");
    try { const r = await newProof(o.ref, phone, await shotData(f!)); if (r.ok) { setSent(true); setO({ ...o, pay: "pending" }); } else setUpErr(r.error === "many" ? ui.tooMany : r.error === "proof" ? ui.payShotBad : ui.formError); } catch { setUpErr(ui.formError); } setUpBusy(false); };
  if (!o) return <section className="wrap py-section flex justify-center"><form className="card w-full max-w-xl p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md" onSubmit={async (e) => { e.preventDefault(); if (busy) return; setBusy(true); setErr(""); const f = new FormData(e.currentTarget);
      setErr(await look(String(f.get("ref") ?? ""), String(f.get("phone") ?? ""))); setBusy(false); }}>
    <div className="flex flex-col gap-gutter-xs"><label htmlFor="ref" className="lbl">{t.refLabel}</label><input id="ref" name="ref" required defaultValue={start} placeholder={t.refHint} autoComplete="off" dir="ltr" maxLength={30} className="field uppercase tracking-wider" /></div>
    <div className="flex flex-col gap-gutter-xs"><label htmlFor="phone" className="lbl">{t.phoneLabel}</label><input id="phone" name="phone" type="tel" required defaultValue={startPhone} autoComplete="tel" placeholder="+92 3XX XXXXXXX" dir="ltr" maxLength={40} className="field" /></div>
    <button disabled={busy} className="btn-buy w-full"><Search size={18} />{busy ? t.busy : t.button}</button><p role="alert" className="font-body text-body-sm text-light-error empty:hidden">{err}</p></form></section>;
  const cancelled = o.status === "cancelled"; const last = cancelled ? [...o.history].reverse().find((h) => h.status !== "cancelled")?.status ?? "new" : o.status; const at = STEPS.indexOf(last as (typeof STEPS)[number]);
  const time = (s: string) => o.history.filter((h) => h.status === s).pop()?.at ?? (s === "new" ? o.created : "");
  // The steps shown. Orders paid online (bank or wallet transfer) have a "Payment confirmed" step after "Order placed";
  // cash on delivery orders do not. The step is done once the payment is marked received in admin.
  const paidOk = o.pay === "verified", payWait = !!o.pay && !paidOk && !cancelled && at === 0;
  type Row = { key: string; name: string; text: string; at: string; state: "done" | "now" | "future" };
  const rows: Row[] = STEPS.flatMap((s, i): Row[] => { const k = KEY[s]; let state: Row["state"] = i < at || (i === at && (s === "delivered" || cancelled)) ? "done" : i === at ? "now" : "future";
    if (cancelled && i > at) state = "future"; if (s === "new" && o.pay && at === 0 && !cancelled) state = "done";
    const row: Row = { key: s, name: t[`s${k}`], text: t[`d${k}`], at: time(s), state };
    if (s !== "new" || !o.pay) return [row];
    return [row, { key: "paid", name: t.sPaid, text: paidOk ? t.dPaid : t.dPaidWait, at: paidOk ? o.payAt : "", state: paidOk ? "done" : payWait ? "now" : "future" }]; });
  // Payment that is not cleared yet (being checked, not accepted, not received) is shown first, across the page.
  const payTop = !!o.pay && !cancelled && o.pay !== "verified", payNeed = payTop && (o.pay === "unclear" || o.pay === "missing");
  const nowName = cancelled ? t.sCancelled : o.pay === "verified" && at === 0 ? t.sPaid : t[`s${KEY[last as keyof typeof KEY]}`];
  const payKick = `${t.payLabel}${o.payment ? ` · ${o.payment}` : ""}`;
  return <section ref={top} className="wrap py-section flex flex-col gap-gutter-lg scroll-mt-24"><Fireworks play={!!party} />
    {cancelled && <div role="status" className="flex items-start gap-gutter-md rounded-lg border-2 border-light-error bg-light-error/5 p-gutter-lg sm:p-gutter-xl"><X className="w-11 h-11 p-2.5 rounded-full bg-light-error text-white shrink-0" /><div className="flex flex-col gap-1"><b className="font-title text-title-lg">{t.sCancelled}</b><span className="font-body text-body-md text-light-on-surface-variant">{o.pay === "unclear" || o.pay === "missing" ? t.dCancelledPay : t.dCancelled}</span>{time("cancelled") && <span className="font-mono text-mono-sm text-light-tertiary">{when(time("cancelled"), lang)}</span>}</div></div>}
    {payNeed && <div role="status" className="rounded-lg border-2 border-light-error bg-light-error/5 p-gutter-lg sm:p-gutter-xl grid grid-cols-1 md:grid-cols-2 gap-gutter-lg md:gap-gutter-xl md:items-center">
      <div className="flex items-start gap-gutter-md"><TriangleAlert className="w-11 h-11 p-2.5 rounded-full bg-light-error text-white shrink-0" /><div className="flex flex-col gap-1"><span className="font-label text-label-md uppercase tracking-widest text-light-error">{payKick}</span><b className="font-title text-title-lg">{t.payAttention}</b><p className="font-body text-body-md text-light-on-surface-variant">{t[PAY_KEY[o.pay!]]}</p></div></div>
      <form className="flex flex-col gap-gutter-sm rounded-md bg-light-surface border border-light-outline-variant p-gutter-md" onSubmit={(e) => { e.preventDefault(); upload(e.currentTarget); }}><label htmlFor="proof2" className="lbl">{ui.payShot}</label><input id="proof2" name="proof" type="file" accept="image/*" required className="field file:me-gutter-md file:rounded-full file:border-0 file:bg-light-secondary file:text-light-on-secondary file:px-gutter-md file:py-1.5 file:font-label file:text-label-md" /><span className="font-body text-body-sm text-light-on-surface-variant">{ui.payShotHelp}</span><button disabled={upBusy} className="btn-buy w-full"><Upload size={18} />{upBusy ? ui.placing : t.payUpload}</button><p role="alert" className="font-body text-body-sm text-light-error empty:hidden">{upErr}</p></form>
    </div>}
    {payTop && !payNeed && <div role="status" className="flex items-start gap-gutter-md rounded-lg border-2 border-light-secondary bg-light-secondary/10 p-gutter-lg sm:p-gutter-xl"><Clock className="w-11 h-11 p-2.5 rounded-full bg-light-secondary text-light-on-secondary shrink-0" /><div className="flex flex-col gap-1"><span className="kick">{payKick}</span><p className="font-title text-title-md">{sent ? t.payUploaded : t[PAY_KEY[o.pay!]]}</p></div></div>}
    <div className="card p-gutter-lg sm:p-gutter-xl flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
      <div className="flex flex-col gap-1 min-w-0"><span className="kick">{t.orderNo}</span><span dir="ltr" className="font-headline text-headline-md text-start break-all">{o.ref}</span>
        <span className="font-body text-body-sm text-light-on-surface-variant">{t.placedOn}: {when(o.created, lang)}<span className="mx-2 opacity-50">·</span>{t.updated}: {when(o.updated, lang)}</span></div>
      <div className="flex flex-col items-start md:items-end gap-gutter-xs"><div className="flex flex-wrap items-center gap-gutter-sm">
        <span className={`inline-flex items-center gap-2 rounded-full px-gutter-md py-1.5 font-label text-label-md uppercase tracking-wider ${cancelled ? "bg-light-error/10 text-light-error" : last === "delivered" ? "bg-light-secondary text-light-on-secondary" : "bg-light-primary text-light-on-primary"}`}>{cancelled ? <X size={14} /> : last === "delivered" ? <Check size={14} /> : <PackageCheck size={14} />}{nowName}</span>
        <button type="button" onClick={refresh} disabled={refreshing} className="btn2 !py-1.5 !px-gutter-md"><RefreshCw size={16} className={refreshing ? "motion-safe:animate-spin" : ""} />{refreshing ? t.refreshing : t.refresh}</button></div>
        <p role="alert" className="font-body text-body-sm text-light-error empty:hidden">{refreshErr}</p></div>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-start">
    <div className="lg:col-span-7 card p-gutter-lg sm:p-gutter-xl">
      <ol className="relative flex flex-col">{rows.map((r, i) => <li key={r.key} className="relative flex gap-gutter-md pb-gutter-lg last:pb-0">
          {i < rows.length - 1 && <span aria-hidden className={`absolute start-[19px] top-10 bottom-0 w-0.5 ${rows[i + 1].state !== "future" ? "bg-light-secondary" : "bg-light-outline-variant"}`} />}
          <span className={`relative z-10 w-10 h-10 shrink-0 rounded-full flex items-center justify-center border-2 ${r.state === "done" ? "bg-light-secondary border-light-secondary text-light-on-secondary" : r.state === "now" ? "bg-light-primary border-light-secondary text-light-on-primary" : "bg-light-surface border-light-outline-variant text-light-outline"}`}>{r.state === "done" ? <Check size={18} /> : r.state === "now" ? <><span className="absolute inset-0 rounded-full border-2 border-light-secondary motion-safe:animate-ping opacity-40" />{r.key === "paid" ? <Wallet size={18} /> : <PackageCheck size={18} />}</> : <span className="font-mono text-mono-sm">{i + 1}</span>}</span>
          <div className={`flex flex-col gap-1 pt-1.5 ${r.state === "future" ? "opacity-45" : ""}`}><span className={`font-title text-title-md ${r.state === "now" ? "text-light-tertiary" : ""}`}>{r.name}</span>{r.state !== "future" && r.text && <span className="font-body text-body-md text-light-on-surface-variant">{r.text}</span>}{r.state !== "future" && r.at && <span className="font-mono text-mono-sm text-light-tertiary">{when(r.at, lang)}</span>}</div></li>)}</ol>
    </div>
    <aside className="lg:col-span-5 flex flex-col gap-gutter-lg lg:sticky lg:top-28">
      {(o.courier || o.tracking || o.note) && <div className="bg-light-primary text-light-on-primary rounded-lg border border-light-secondary p-gutter-lg flex flex-col gap-gutter-md">
        {o.courier && <div className="flex flex-col gap-1"><span className="kick-gold">{t.courier}</span><span className="font-headline text-headline-sm">{o.courier}</span></div>}
        {o.tracking && <div className="flex flex-col gap-1"><span className="kick-gold">{t.tracking}</span><span className="flex items-center gap-gutter-sm"><span dir="ltr" className="font-mono text-mono-sm text-[17px] tracking-wider">{o.tracking}</span><button type="button" aria-label={copied ? ui.copied : ui.copy} onClick={() => { navigator.clipboard?.writeText(o.tracking).then(() => setCopied(true)); }} className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-light-secondary/60 hover:bg-light-on-primary/10">{copied ? <Check size={14} /> : <Copy size={14} />}</button></span></div>}
        {o.link && <a href={o.link} target="_blank" rel="noopener noreferrer" className="btn3 self-start">{t.trackLink}<ExternalLink size={16} /></a>}
        {o.note && <div className="flex flex-col gap-1 border-t border-soft-botanical-green pt-gutter-md"><span className="kick-gold">{t.note}</span><p className="font-body text-body-md opacity-90 whitespace-pre-line">{o.note}</p></div>}</div>}
      <div className="card p-gutter-lg flex flex-col gap-gutter-md">
        <span className="kick">{t.items}</span><ul className="flex flex-col gap-gutter-sm">{o.lines.map((l, i) => <li key={i} className="flex justify-between gap-gutter-sm font-body text-body-md"><span>{l.name}</span><span className="font-mono text-mono-sm text-light-tertiary text-end shrink-0">{[l.size, packName(ui, l.pack)].filter(Boolean).join(" · ")} × {l.qty}</span></li>)}</ul>
        <div className="flex justify-between gap-gutter-sm border-t border-light-outline-variant pt-gutter-sm font-title text-title-md"><span>{t.total}</span><span className="font-mono text-mono-sm">{o.total === null ? ui.tbd : fmt(currency, o.total)}</span></div>
</div>
      <p className="font-body text-body-sm text-light-on-surface-variant">{t.help} <Link href={`/${lang}/contact`} className="underline">{ui.contactUs}</Link></p>
      <button type="button" onClick={() => { setO(null); setCopied(false); setRefreshErr(""); setErr(""); keep(lang, "", ""); }} className="btn2 self-start">{t.another}</button>
    </aside></div></section>;
}
