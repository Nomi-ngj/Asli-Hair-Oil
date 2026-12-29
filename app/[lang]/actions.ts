"use server";
import crypto from "node:crypto";
import { db } from "@/lib/db"; import { items, languages, defaultLang } from "@/lib/content"; import { feeFor } from "@/lib/shipping"; import { limited, waitFor, failed } from "@/lib/limit"; import { bundles, packMix, packsOf } from "@/lib/packs"; import { findCode, discountOf, type Rule, type CodeError } from "@/lib/coupons"; import { moveStock } from "@/lib/stock"; import { digits, isStatus, type History, type Status } from "@/lib/orders"; import { phoneWith, prettyWith } from "@/lib/phone"; import { allCountries, countryName, dialOf, DEFAULT_DIAL } from "@/lib/places"; import { clean } from "@/lib/analytics"; import { codeOf, isVid } from "@/lib/visitor"; import { checkoutConfig, extraFields } from "@/lib/checkout-fields"; import { saveProof, dropProof, proofsOf } from "@/lib/proofs"; import { isPay, PAY_NAMES, type PayStatus } from "@/lib/pay";
const s = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const okEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
export async function sendMessage(f: Record<string, string>): Promise<{ ok?: boolean; error?: string }> {
  if (await limited("message", 8)) return { error: "many" };
  const m = { name: s(f?.name), email: s(f?.email), phone: s(f?.phone), subject: s(f?.subject), message: s(f?.message, 4000) };
  if (!m.name || !okEmail(m.email) || !m.subject || !m.message) return { error: "form" };
  db().prepare("insert into messages(name,email,phone,subject,message) values(@name,@email,@phone,@subject,@message)").run(m); return { ok: true };
}
// Checks a discount code at checkout. "First order only" is checked again with the phone number when the order is placed.
export async function checkCode(code: string): Promise<{ rule?: Rule; error?: CodeError | "many" }> {
  if (await limited("code", 30)) return { error: "many" };
  return findCode(s(code, 40));
}
// files: the payment screenshot ("proof"), needed when the customer pays by transfer (bank, Easypaisa, JazzCash).
export async function placeOrder(langIn: string, cart: { id: number; pack?: number; qty: number }[], f: Record<string, string>, files?: FormData): Promise<{ ref?: string; error?: string; code?: CodeError }> {
  if (await limited("order", 10)) return { error: "many" };
  const lang = languages().find((l) => l.code === langIn)?.code ?? defaultLang().code;
  const land = allCountries().find((c) => c.code === f?.country && c.ship); if (!land) return { error: "form" }; // a country you deliver to (Countries and places in admin)
  // which fields are shown and required is set in admin (Checkout fields). A hidden field is never saved, even if it is sent.
  const cfg = checkoutConfig(); const noHouse = cfg.address.show && cfg.noHouse && f?.noHouse === "on"; const area = s(f?.area === "__other" ? f?.areaOther : f?.area, 100);
  const customer = { country: countryName(land, "en"), countryCode: land.code, fullName: s(f?.fullName), email: cfg.email.show ? s(f?.email) : "", phone: s(f?.phone), address: cfg.address.show && !noHouse ? s(f?.address, 400) : "", landmark: noHouse ? s(f?.landmark) : "", city: s(f?.city === "__other" ? f?.cityOther : f?.city), area: cfg.area.show ? area : "", postalCode: cfg.postalCode.show ? s(f?.postalCode, 20) : "" };
  if (!customer.fullName || !customer.phone || !customer.city || (cfg.email.req && !customer.email) || (customer.email && !okEmail(customer.email)) || (cfg.area.req && !customer.area) || (cfg.address.req && !(noHouse ? customer.landmark : customer.address)) || (cfg.postalCode.req && !customer.postalCode)) return { error: "form" };
  // the shop's own fields, saved with the label they had at the time
  const extra: { label: string; value: string }[] = [];
  for (const x of extraFields(lang)) { const v = s(f?.[x.name], x.kind === "long" ? 1000 : 200); if (!v) { if (x.req) return { error: "form" }; continue; } if ((x.kind === "choice" && !x.options.some((o) => o.value === v)) || (x.kind === "number" && !Number.isFinite(Number(v)))) return { error: "form" }; extra.push({ label: x.own, value: x.kind === "tick" ? "Yes" : v }); }
  // the number with the country code chosen next to it (Pakistan when none), saved as +92 3XX XXXXXXX or +971 501234567
  const pd = dialOf(s(f?.phoneCc, 4)) ?? dialOf(DEFAULT_DIAL), wd = dialOf(s(f?.whatsappCc, 4)) ?? pd;
  const mobile = phoneWith(pd, customer.phone); if (!mobile) return { error: "phone" }; customer.phone = prettyWith(mobile, pd);
  // WhatsApp messages about the order go to this number. Ticked "same as this phone number": the phone number.
  // Hidden, or optional and left empty: the phone number too.
  const typed = cfg.whatsapp.show ? s(f?.whatsapp, 40) : "", same = f?.waSame === "on" || (!cfg.whatsapp.req && !typed);
  const wa = same ? mobile : phoneWith(wd, typed); if (!wa) return { error: typed ? "phone" : "form" }; const whatsapp = prettyWith(wa, same ? pd : wd);
  if (!Array.isArray(cart) || !cart.length || cart.length > 50) return { error: "form" };
  const products = items("product", lang); const seen = new Set<string>(); const lines: { id: number; name: string; size: string; pack: number; price: number | null; qty: number }[] = [];
  for (const c of cart) { // prices always come from the database, never from the browser
    const p = products.find((x) => x.id === c?.id); const pack = c?.pack ?? 1; if (!p || !p.data.inStock || !Number.isInteger(pack) || seen.has(`${p.id}-${pack}`) || !Number.isInteger(c.qty) || c.qty < 1 || c.qty > 99) return { error: "form" };
    const price = pack === 1 ? p.data.price as number | null : p.data.price == null ? undefined : bundles(p.data.packs).find((x) => x.n === pack)?.price; if (price === undefined) return { error: "form" };
    seen.add(`${p.id}-${pack}`); // single bottles are charged, and saved on the order, as the packs they make up (2 bottles = one 2-bottle pack)
    for (const x of pack === 1 && price !== null ? packMix(c.qty, packsOf(p.data)) : [{ n: pack, price, qty: c.qty }]) { const same = lines.find((l) => l.id === p.id && l.pack === x.n); if (same) same.qty += x.qty; else lines.push({ id: p.id, name: p.t("name"), size: p.t("size"), pack: x.n, price: x.price, qty: x.qty }); }
  }
  const methods = items("payment", lang); const pay = methods.find((p) => String(p.id) === f.payment); if (methods.length && !pay) return { error: "form" };
  const manual = pay?.data.format === "manual"; // paid by transfer: the screenshot is checked in admin
  const subtotal = lines.some((l) => l.price === null) ? null : lines.reduce((a, l) => a + l.price! * l.qty, 0);
  let code = "", discount = 0; // the code is checked again here: it may have expired or been used up since it was applied
  if (s(f?.code, 40)) { const c = findCode(s(f.code, 40), customer.phone); if (c.error) return { error: "code", code: c.error }; if (subtotal !== null) { if (c.rule!.min !== null && subtotal < c.rule!.min) return { error: "code", code: "min" }; discount = discountOf(c.rule!, subtotal); } code = c.rule!.code; }
  const after = subtotal === null ? null : subtotal - discount; const ship = feeFor(customer.city, after, lines.reduce((a, l) => a + l.qty * l.pack, 0), land.code);
  const ref = "AN-" + crypto.randomBytes(4).toString("hex").toUpperCase();
  const now = new Date().toISOString().slice(0, 19).replace("T", " ");
  const proof = manual ? await saveProof(files instanceof FormData ? files.get("proof") : null) : null; if (manual && !proof) return { error: "proof" };
  let src = ""; try { src = JSON.stringify(clean(JSON.parse(String(f?.src ?? "{}")))); } catch {} // where the customer came from (ad, search, social)
  // Stock (in bottles) is checked and taken off in the same step as saving the order, so two customers cannot buy the last bottle.
  const ok = db().transaction(() => { if (!moveStock(lines, -1, "order", ref)) return false;
    db().prepare("insert into orders(ref,customer,lines,subtotal,shipping,total,payment,lang,history,updated,src,code,discount,proofs,paystatus,visitor) values(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").run(ref, JSON.stringify({ ...customer, whatsapp, ...(extra.length ? { extra } : {}) }), JSON.stringify(lines), subtotal, ship, after === null || ship === null ? null : after + ship, pay?.t("name") ?? "", lang, JSON.stringify([{ status: "new", at: now }]), now, src, code, discount, JSON.stringify(proof ? [{ file: proof, at: now }] : []), manual ? "pending" : "", isVid(f?.vid) ? codeOf(f.vid) : ""); return true; }).immediate();
  if (!ok) { if (proof) await dropProof(proof); return { error: "stock" }; }
  return { ref };
}

export type Tracked = { ref: string; created: string; updated: string; status: Status; history: History; courier: string; tracking: string; link: string; note: string; lines: { name: string; size: string; pack: number; qty: number }[]; total: number | null; city: string; pay: PayStatus | null; payment: string; payAt: string };
// Order number plus the phone number used at checkout, so nobody can look up someone else's order by guessing numbers.
export async function trackOrder(refIn: string, phoneIn: string): Promise<{ order?: Tracked; error?: string; wait?: number }> {
  // Only wrong number/phone tries count (20 per 10 minutes), so reloading or refreshing your own order never locks you out.
  const wait = await waitFor("trackfail", 20); if (wait) return { error: "many", wait };
  const o = findOrder(refIn, phoneIn); if (!o) { await failed("trackfail"); return { error: "none" }; } const c = JSON.parse(o.customer);
  const history = (JSON.parse(o.history || "[]") as History).filter((h) => isStatus(h?.status));
  return { order: { ref: o.ref, created: o.created, updated: o.updated || o.created, status: isStatus(o.status) ? o.status : "new", history, courier: o.courier ?? "", tracking: o.tracking ?? "", link: o.link ?? "", note: o.note ?? "", city: String(c.city ?? ""),
    lines: (JSON.parse(o.lines) as any[]).map((l) => ({ name: String(l.name), size: String(l.size ?? ""), pack: Number(l.pack ?? 1), qty: Number(l.qty) })), total: o.total, pay: isPay(o.paystatus) ? o.paystatus : null, payment: String(o.payment ?? ""),
    // when the payment was marked received in admin (from the order's change log)
    payAt: o.paystatus === "verified" ? String(((JSON.parse(o.changes || "[]") as { at?: string; field?: string; to?: string }[]).filter((c) => c?.field === "Payment" && c?.to === PAY_NAMES.verified).pop()?.at) ?? "") : "" } };
}
// The order with this number, if the phone number (or WhatsApp number) used at checkout matches.
function findOrder(refIn: string, phoneIn: string) {
  const ref = s(refIn, 30).toUpperCase().replace(/\s+/g, ""), phone = digits(s(phoneIn, 40)); if (!ref || phone.length < 7) return null;
  const o = db().prepare("select * from orders where ref=?").get(ref.startsWith("AN-") ? ref : `AN-${ref}`) as Record<string, any> | undefined;
  const c = o ? JSON.parse(o.customer) : null; return o && [c?.phone, c?.whatsapp].some((p) => p && digits(String(p)) === phone) ? o : null;
}
// A new payment screenshot from the tracking page, when the first one was not accepted or is still waiting. The old ones are kept.
export async function newProof(refIn: string, phoneIn: string, files: FormData): Promise<{ ok?: boolean; error?: string }> {
  if (await limited("proof", 10)) return { error: "many" };
  const o = findOrder(refIn, phoneIn); if (!o || !isPay(o.paystatus) || o.paystatus === "verified" || o.status === "cancelled") return { error: "none" };
  const proof = await saveProof(files instanceof FormData ? files.get("proof") : null); if (!proof) return { error: "proof" };
  const now = new Date().toISOString().slice(0, 19).replace("T", " ");
  db().transaction(() => { const cur = db().prepare("select proofs,paystatus,changes from orders where id=?").get(o.id) as { proofs: string; paystatus: string; changes: string };
    const changes = JSON.parse(cur.changes || "[]"); if (cur.paystatus !== "pending") changes.push({ at: now, field: "Payment", from: PAY_NAMES[cur.paystatus as PayStatus] ?? cur.paystatus, to: `${PAY_NAMES.pending} (new screenshot from the customer)` });
    db().prepare("update orders set proofs=?,paystatus='pending',changes=?,updated=? where id=?").run(JSON.stringify([...proofsOf(cur), { file: proof, at: now }]), JSON.stringify(changes), now, o.id); }).immediate();
  return { ok: true };
}
