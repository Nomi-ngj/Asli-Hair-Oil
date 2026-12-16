"use client";
// Orders list in admin: the status dropdown that saves as soon as you pick, and the payment screenshot that opens
// full size with the buttons to accept or reject the payment.
import { useEffect, useRef, useState } from "react";
import { PAY, PAY_NAMES, type PayStatus } from "@/lib/pay";

type Action = (f: FormData) => void | Promise<void>;

export function StatusSelect({ id, refNo, status, names, action, back }: { id: number; refNo: string; status: string; names: Record<string, string>; action: Action; back: string }) {
  const form = useRef<HTMLFormElement>(null); const [busy, setBusy] = useState(false);
  return <form ref={form} action={action} onSubmit={() => setBusy(true)}><input type="hidden" name="id" value={id} /><input type="hidden" name="quick" value="1" /><input type="hidden" name="back" value={back} />
    <select name="status" defaultValue={status} disabled={busy} aria-label={`Status of ${refNo}`} className="field py-1.5 px-2 text-body-sm min-w-40"
      onChange={(e) => { if (e.target.value === "cancelled" && !confirm(`Cancel ${refNo}? Its bottles go back in stock.`)) { e.target.value = status; return; } form.current?.requestSubmit(); }}>
      {Object.entries(names).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></form>;
}

export type Proof = { file: string; at: string };
export function ProofViewer({ id, refNo, total, method, pay, proofs, action, back, open, send, cancelledNote, big }: { id: number; refNo: string; total: string; method: string; pay: PayStatus; proofs: Proof[]; action: Action; back: string; open?: boolean; send: { href: string; label: string; to: string } | null; cancelledNote?: boolean; big?: boolean }) {
  const dlg = useRef<HTMLDialogElement>(null); const list = [...proofs].reverse(); const [pick, setPick] = useState(0); const shown = list[pick];
  useEffect(() => { if (open) dlg.current?.showModal(); }, [open]);
  const btn = (s: PayStatus) => s === "verified" ? "Approve: payment received" : s === "unclear" ? "Reject: screenshot fake or unclear" : s === "missing" ? "Reject: payment not received" : "Back to waiting";
  if (!list.length) return null;
  const show = (i: number) => { setPick(i); dlg.current?.showModal(); };
  return <>
    {big ? <div className="flex flex-wrap gap-4">{list.map((p, i) => <button key={p.file} type="button" onClick={() => show(i)} title="See it full size" className={`flex flex-col gap-2 text-body-sm text-start ${i ? "opacity-60 hover:opacity-100" : ""}`}><img src={`/admin/proof/${p.file}`} alt={`Payment screenshot for ${refNo}`} className="w-36 h-48 object-cover rounded-sm border border-light-outline-variant bg-light-surface-container hover:ring-2 hover:ring-light-primary" />{p.at} UTC</button>)}</div> :
    <button type="button" onClick={() => show(0)} title="See the payment screenshot full size" className="relative shrink-0 rounded-sm border border-light-outline-variant bg-light-surface-container overflow-hidden w-14 h-16 hover:ring-2 hover:ring-light-primary">
      <img src={`/admin/proof/${list[0].file}`} alt={`Payment screenshot for ${refNo}`} loading="lazy" className="w-full h-full object-cover" />
      {list.length > 1 && <span className="absolute bottom-0 end-0 bg-light-primary text-light-on-primary text-[10px] px-1 rounded-ss-sm">{list.length}</span>}</button>}
    <dialog ref={dlg} onClose={() => { const u = new URL(location.href); if (u.searchParams.has("open")) { u.searchParams.delete("open"); u.searchParams.delete("ok"); u.searchParams.delete("error"); history.replaceState(history.state, "", u); } }} onClick={(e) => { if (e.target === dlg.current) dlg.current?.close(); }} className="m-auto w-[min(1000px,96vw)] max-h-[94vh] rounded-lg p-0 bg-light-surface text-light-on-surface backdrop:bg-black/70">
      <div className="grid md:grid-cols-[1fr_320px] max-h-[94vh]">
        <div className="bg-black/90 flex flex-col items-center justify-center p-3 gap-3 min-h-64 overflow-auto">
          {shown && <img src={`/admin/proof/${shown.file}`} alt={`Payment screenshot for ${refNo}`} className="max-h-[78vh] w-auto object-contain" />}
          {list.length > 1 && <div className="flex gap-2 flex-wrap justify-center">{list.map((p, i) => <button key={p.file} type="button" onClick={() => setPick(i)} className={`w-12 h-14 rounded-sm overflow-hidden border-2 ${i === pick ? "border-white" : "border-transparent opacity-60"}`}><img src={`/admin/proof/${p.file}`} alt="" className="w-full h-full object-cover" /></button>)}</div>}
        </div>
        <div className="p-5 flex flex-col gap-3 overflow-auto">
          <div className="flex justify-between items-start gap-2"><b>{refNo}</b><button type="button" onClick={() => dlg.current?.close()} className="text-2xl leading-none px-2" aria-label="Close">×</button></div>
          {shown && <p className="text-body-sm text-light-on-surface-variant">Uploaded {shown.at} UTC{list.length > 1 ? ` · ${pick === 0 ? "newest" : "older"} of ${list.length}` : ""}</p>}
          <p>Paid by <b>{method}</b>: <b>{total}</b>.<br />Now: <b>{PAY_NAMES[pay]}</b></p>
          <p className="text-body-sm text-light-on-surface-variant">Check that the money is in your account (amount, name and transaction ID) before you approve it. A fake or edited screenshot will not show up in your bank or wallet app.</p>
          <form action={action} className="flex flex-col gap-2"><input type="hidden" name="id" value={id} /><input type="hidden" name="back" value={back} />
            {PAY.filter((s) => s !== pay).map((s) => <button key={s} name="paystatus" value={s} className={`${s === "verified" ? "btn-buy" : s === "pending" ? "btn" : "btn2"} py-2 px-4`}>{btn(s)}</button>)}</form>
          {cancelledNote && <p className="text-body-sm text-light-on-surface-variant">This order is cancelled, so the customer can no longer upload a new screenshot. Send the “Cancelled” status update from the order details: it tells them the order was cancelled because the payment could not be confirmed.</p>}
          {send && <div className="flex flex-col gap-1 border-t border-light-outline-variant pt-3"><a href={send.href} target="_blank" rel="noopener noreferrer" className={`${pay === "verified" ? "btn2" : "btn-buy"} py-2 px-4`}>{send.label}</a><span className="text-body-sm text-light-on-surface-variant">To {send.to}. Opens WhatsApp with the message written. You can change the wording under Page text, WhatsApp messages.</span></div>}
        </div>
      </div>
    </dialog></>;
}

// Super admin only. Ticked orders on the list are sent with this form (each tick box points at it with form="…").
// "Select all" ticks every order shown on this page. Deleting asks first, with the number of orders.
export function BulkDelete({ formId, action, back }: { formId: string; action: Action; back: string }) {
  const [n, setN] = useState(0); const [total, setTotal] = useState(0); const all = useRef<HTMLInputElement>(null); const [busy, setBusy] = useState(false);
  const boxes = () => [...document.querySelectorAll<HTMLInputElement>(`input[type=checkbox][name=ids][form="${formId}"]`)];
  useEffect(() => {
    const count = () => { const b = boxes(), on = b.filter((x) => x.checked).length; setN(on); setTotal(b.length); if (all.current) { all.current.checked = !!b.length && on === b.length; all.current.indeterminate = on > 0 && on < b.length; } };
    count(); document.addEventListener("change", count); return () => document.removeEventListener("change", count);
  }, []);
  if (!total) return null;
  const toggle = (on: boolean) => { for (const b of boxes()) b.checked = on; document.dispatchEvent(new Event("change")); };
  return <form id={formId} action={action} onSubmit={(e) => { if (!n || !confirm(`Delete ${n} order${n === 1 ? "" : "s"} for good?\n\nThis cannot be undone. ${n === 1 ? "The order disappears" : "They disappear"} from the orders list, Sales and Analytics, and ${n === 1 ? "its" : "their"} payment screenshots are deleted. Bottles of orders that were not shipped yet go back in stock.`)) { e.preventDefault(); return; } setBusy(true); }}
    className="card px-4 py-3 mb-3 flex flex-wrap items-center gap-x-4 gap-y-2"><input type="hidden" name="back" value={back} />
    <label className="flex items-center gap-2 cursor-pointer"><input ref={all} type="checkbox" onChange={(e) => toggle(e.target.checked)} className="w-5 h-5 accent-light-primary" />Select all on this page</label>
    <span className="text-body-sm text-light-on-surface-variant">{n ? `${n} selected` : "Tick orders to delete them"}</span>
    {n > 0 && <button type="button" onClick={() => toggle(false)} className="underline text-body-sm">Clear</button>}
    <button disabled={!n || busy} className="ms-auto rounded-sm border border-light-error text-light-error px-4 py-1.5 font-medium disabled:opacity-40 hover:bg-light-error hover:text-white">{busy ? "Deleting…" : `Delete selected${n ? ` (${n})` : ""}`}</button>
  </form>;
}

// Super admin only: delete one order from its details page, after a confirmation.
export function DeleteOrder({ id, refNo, action, back }: { id: number; refNo: string; action: Action; back: string }) {
  const [busy, setBusy] = useState(false);
  return <form action={action} onSubmit={(e) => { if (!confirm(`Delete order ${refNo} for good?\n\nThis cannot be undone. It disappears from the orders list, Sales and Analytics, and its payment screenshots are deleted. If it was not shipped yet, its bottles go back in stock.`)) { e.preventDefault(); return; } setBusy(true); }}>
    <input type="hidden" name="ids" value={id} /><input type="hidden" name="back" value={back} />
    <button disabled={busy} className="rounded-sm border border-light-error text-light-error px-5 py-2.5 font-medium disabled:opacity-40 hover:bg-light-error hover:text-white">{busy ? "Deleting…" : "Delete this order"}</button></form>;
}
