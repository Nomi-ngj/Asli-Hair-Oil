"use server";
import crypto from "node:crypto";
import { db } from "@/lib/db"; import { items, languages, defaultLang } from "@/lib/content"; import { feeFor } from "@/lib/shipping"; import { limited } from "@/lib/limit";
const s = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const okEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
export async function sendMessage(f: Record<string, string>): Promise<{ ok?: boolean; error?: string }> {
  if (await limited("message", 8)) return { error: "many" };
  const m = { name: s(f?.name), email: s(f?.email), phone: s(f?.phone), subject: s(f?.subject), message: s(f?.message, 4000) };
  if (!m.name || !okEmail(m.email) || !m.subject || !m.message) return { error: "form" };
  db().prepare("insert into messages(name,email,phone,subject,message) values(@name,@email,@phone,@subject,@message)").run(m); return { ok: true };
}
export async function placeOrder(langIn: string, cart: { id: number; qty: number }[], f: Record<string, string>): Promise<{ ref?: string; error?: string }> {
  if (await limited("order", 10)) return { error: "many" };
  const lang = languages().find((l) => l.code === langIn)?.code ?? defaultLang().code;
  if (f?.country !== "PK") return { error: "form" }; // Pakistan is the only country for now
  const customer = { country: "Pakistan", fullName: s(f?.fullName), email: s(f?.email), phone: s(f?.phone), address: s(f?.address, 400), city: s(f?.city === "__other" ? f?.cityOther : f?.city), area: s(f?.area === "__other" ? f?.areaOther : f?.area, 100), postalCode: s(f?.postalCode, 20) };
  if (Object.values(customer).some((v) => !v) || !okEmail(customer.email) || customer.phone.replace(/\D/g, "").length < 7) return { error: "form" };
  if (!Array.isArray(cart) || !cart.length || cart.length > 50) return { error: "form" };
  const products = items("product", lang); const seen = new Set<number>(); const lines = [];
  for (const c of cart) { // prices always come from the database, never from the browser
    const p = products.find((x) => x.id === c?.id); if (!p || !p.data.inStock || seen.has(p.id) || !Number.isInteger(c.qty) || c.qty < 1 || c.qty > 99) return { error: "form" };
    seen.add(p.id); lines.push({ id: p.id, name: p.t("name"), size: p.t("size"), price: p.data.price as number | null, qty: c.qty });
  }
  const methods = items("payment", lang); const pay = methods.find((p) => String(p.id) === f.payment); if (methods.length && !pay) return { error: "form" };
  const subtotal = lines.some((l) => l.price === null) ? null : lines.reduce((a, l) => a + l.price! * l.qty, 0); const ship = f.city === "__other" ? null : feeFor(customer.city, subtotal);
  const ref = "AN-" + crypto.randomBytes(4).toString("hex").toUpperCase();
  db().prepare("insert into orders(ref,customer,lines,subtotal,shipping,total,payment,lang) values(?,?,?,?,?,?,?,?)").run(ref, JSON.stringify(customer), JSON.stringify(lines), subtotal, ship, subtotal === null || ship === null ? null : subtotal + ship, pay?.t("name") ?? "", lang);
  return { ref };
}
