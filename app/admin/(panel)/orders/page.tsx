import Link from "next/link"; import { db } from "@/lib/db"; import { isSuper, requireAdmin } from "@/lib/auth"; import { defaultLang, money } from "@/lib/content"; import { Note, Title, one, type SP } from "@/lib/admin-view"; import { setOrder, setPayment } from "../../actions"; import { PAY, PAY_NAMES, isPay, type PayStatus } from "@/lib/pay"; import { proofsOf } from "@/lib/proofs"; import { STATUSES, isStatus } from "@/lib/orders"; import { orderLinks } from "@/lib/whatsapp"; import { base } from "@/lib/seo"; import { BulkDelete, ProofViewer, StatusSelect } from "@/components/admin-orders"; import { deleteOrders } from "../../order-actions"; import { NAMES } from "./names";
// Orders as a short list: search, filters, the status you can change right there and the payment screenshot to approve.
// "See details" opens everything about one order on its own page.
const PER = 50;
const PAY_SHORT: Record<PayStatus, string> = { pending: "Check payment", verified: "Paid", unclear: "Rejected: unclear", missing: "Rejected: not received" };
const payChip = (p: PayStatus) => p === "pending" ? "bg-light-secondary text-light-on-secondary" : p === "verified" ? "bg-light-primary text-light-on-primary" : "bg-light-error text-white";
const day = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
export default async function P({ searchParams }: { searchParams: SP }) {
  await requireAdmin(); const su = await isSuper(); const sp = await searchParams; const root = await base(); const d = defaultLang().code; const $ = (n: number | null) => money(n, d) ?? "To be confirmed";
  const f = { q: (one(sp.q) ?? "").trim().slice(0, 100), status: one(sp.status) ?? "", pay: one(sp.pay) ?? "", method: one(sp.method) ?? "", from: day(one(sp.from)), to: day(one(sp.to)) };
  let page = Math.max(1, Math.floor(Number(one(sp.page)) || 1));
  const where: string[] = [], args: (string | number)[] = [];
  if (isStatus(f.status)) where.push("status=?"), args.push(f.status); else if (f.status === "open") where.push("status not in ('delivered','cancelled')");
  if (isPay(f.pay)) where.push("paystatus=?"), args.push(f.pay); else if (f.pay === "none") where.push("coalesce(paystatus,'')=''");
  if (f.method) where.push("payment=?"), args.push(f.method);
  if (f.from) where.push("created>=?"), args.push(f.from); if (f.to) where.push("created<?"), args.push(`${f.to} 99`);
  let list = db().prepare(`select * from orders${where.length ? ` where ${where.join(" and ")}` : ""} order by id desc`).all(...args) as any[];
  if (f.q) { const q = f.q.toLowerCase(), qd = f.q.replace(/\D/g, ""); list = list.filter((o) => { const c = JSON.parse(o.customer); const dg = (s: unknown) => String(s ?? "").replace(/\D/g, "");
    return String(o.ref).toLowerCase().includes(q) || String(c.fullName ?? "").toLowerCase().includes(q) || String(c.email ?? "").toLowerCase().includes(q) || (qd.length >= 3 && [c.phone, c.whatsapp].some((p) => { const x = dg(p); return x.includes(qd) || x.includes(qd.replace(/^0/, "")); })); }); }
  const total = list.length, pages = Math.max(1, Math.ceil(total / PER)); if (page > pages) page = pages; /* after deleting the last orders of the last page */ const rows = list.slice((page - 1) * PER, page * PER);
  const methods = (db().prepare("select distinct payment from orders where payment<>'' order by payment").all() as { payment: string }[]).map((x) => x.payment);
  const toCheck = (db().prepare("select count(*) n from orders where paystatus='pending' and status<>'cancelled'").get() as { n: number }).n;
  const qs = (extra: Record<string, string | number> = {}) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...f, page: page > 1 ? page : "", ...extra })) if (v !== "" && v !== undefined) u.set(k, String(v)); const s = u.toString(); return s ? `?${s}` : ""; };
  const here = `/admin/orders${qs()}`; const openId = Number(one(sp.open)) || 0; const filtered = Object.values(f).some(Boolean);
  return <><Title help="Orders from the checkout, newest first. Change an order's status right in the list. For bank, Easypaisa and JazzCash payments, click the screenshot to see it full size and approve or reject the payment. “See details” opens everything about the order: customer, items, courier and tracking, edits and WhatsApp messages." right={toCheck ? <Link href={`/admin/orders?pay=pending`} className="btn-buy py-2 px-4">{toCheck} payment{toCheck > 1 ? "s" : ""} to check</Link> : undefined}>Orders</Title><Note sp={sp} />
    <form className="card p-4 mb-4 grid sm:grid-cols-2 lg:grid-cols-7 gap-3 items-end" role="search">
      <label className="flex flex-col gap-1 sm:col-span-2"><span className="lbl">Search</span><input name="q" defaultValue={f.q} placeholder="Order number, name, phone or email" className="field py-2" /></label>
      <label className="flex flex-col gap-1"><span className="lbl">Order status</span><select name="status" defaultValue={f.status} className="field py-2"><option value="">All</option><option value="open">Not finished (not delivered or cancelled)</option>{STATUSES.map((s) => <option key={s} value={s}>{NAMES[s]}</option>)}</select></label>
      <label className="flex flex-col gap-1"><span className="lbl">Payment</span><select name="pay" defaultValue={f.pay} className="field py-2"><option value="">All</option>{PAY.map((s) => <option key={s} value={s}>{PAY_NAMES[s]}</option>)}<option value="none">Pay on delivery (no screenshot)</option></select></label>
      <label className="flex flex-col gap-1"><span className="lbl">Payment method</span><select name="method" defaultValue={f.method} className="field py-2"><option value="">All</option>{methods.map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
      <div className="grid grid-cols-2 gap-2 sm:col-span-2 lg:col-span-2"><label className="flex flex-col gap-1"><span className="lbl">From</span><input type="date" name="from" defaultValue={f.from} className="field py-2 px-2" /></label><label className="flex flex-col gap-1"><span className="lbl">To</span><input type="date" name="to" defaultValue={f.to} className="field py-2 px-2" /></label></div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-7"><button className="btn py-2 px-5">Search</button>{filtered && <Link href="/admin/orders" className="underline text-body-sm">Clear search and filters</Link>}<span className="text-body-sm text-light-on-surface-variant ms-auto">{total} order{total === 1 ? "" : "s"}{filtered ? " found" : ""}. Dates are in UTC.</span></div>
    </form>
    {su && rows.length > 0 && <BulkDelete formId="delete-orders" action={deleteOrders} back={here} />}
    {!rows.length ? <p className="card p-5">{filtered ? "No orders match this search." : "No orders yet."}</p> :
    <div className="card divide-y divide-light-outline-variant">{rows.map((o) => { const c = JSON.parse(o.customer); const pay: PayStatus | null = isPay(o.paystatus) ? o.paystatus : null; const proofs = proofsOf(o); const lines = JSON.parse(o.lines) as { qty: number; pack?: number }[]; const n = lines.reduce((a, l) => a + l.qty, 0);
      const wa = pay && pay !== "pending" && !(o.status === "cancelled" && pay !== "verified") ? orderLinks(o, root) : null;
      const send = wa && pay ? { href: pay === "verified" ? wa.payOk : pay === "unclear" ? wa.payUnclear : wa.payMissing, label: pay === "verified" ? "Send on WhatsApp: payment received" : pay === "unclear" ? "Send on WhatsApp: screenshot not accepted" : "Send on WhatsApp: payment not received", to: wa.to } : null;
      return <div key={o.id} className="flex flex-wrap md:flex-nowrap items-center gap-x-4 gap-y-2 p-3">
        {su && <input type="checkbox" name="ids" value={o.id} form="delete-orders" aria-label={`Select ${o.ref}`} className="w-5 h-5 shrink-0 accent-light-primary" />}
        <div className="w-14 shrink-0 flex justify-center">{pay && proofs.length ? <ProofViewer id={o.id} refNo={o.ref} total={$(o.total)} method={o.payment} pay={pay} proofs={proofs} action={setPayment} back={`${here}${here.includes("?") ? "&" : "?"}open=${o.id}`} open={openId === o.id} send={send} cancelledNote={o.status === "cancelled" && (pay === "unclear" || pay === "missing")} /> : pay ? <span className="w-14 h-16 rounded-sm border border-dashed border-light-error text-light-error text-[10px] leading-tight flex items-center justify-center text-center p-1">No screenshot</span> : <span className="w-14 h-16 rounded-sm bg-light-surface-container text-[10px] leading-tight text-light-on-surface-variant flex items-center justify-center text-center p-1">Pay on delivery</span>}</div>
        <div className="min-w-0 flex-1 basis-56"><div className="flex flex-wrap items-center gap-2"><b>{o.ref}</b>{pay && <span className={`rounded-full px-2 py-0.5 text-body-sm ${payChip(pay)}`}>{PAY_SHORT[pay]}</span>}</div>
          <div className="truncate">{c.fullName} · <span dir="ltr">{c.phone}</span></div><div className="text-body-sm text-light-on-surface-variant truncate">{c.city} · {o.created} UTC</div></div>
        <div className="basis-40 shrink-0 text-body-sm"><b className="text-body-md">{$(o.total)}</b><br />{n} item{n === 1 ? "" : "s"} · {o.payment}</div>
        <StatusSelect key={`${o.status}-${o.updated}`} id={o.id} refNo={o.ref} status={o.status} names={NAMES} action={setOrder} back={here} />
        <Link href={`/admin/orders/${o.id}${qs() ? `?from=${encodeURIComponent(qs())}` : ""}`} className="btn2 py-1.5 px-4 shrink-0">See details</Link>
      </div>; })}</div>}
    {pages > 1 && <nav className="flex flex-wrap items-center justify-center gap-3 mt-4">{page > 1 && <Link href={`/admin/orders${qs({ page: page - 1 })}`} className="btn2 py-1.5 px-4">Newer</Link>}<span className="text-body-sm">Page {page} of {pages}</span>{page < pages && <Link href={`/admin/orders${qs({ page: page + 1 })}`} className="btn2 py-1.5 px-4">Older</Link>}</nav>}
  </>;
}
