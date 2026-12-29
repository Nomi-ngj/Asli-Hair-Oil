import "server-only";
// One-click WhatsApp messages: a link opens WhatsApp with the customer's number and the message already written,
// and you press send. Free, nothing is sent by the site itself. The wording is edited in admin
// (Page text, then WhatsApp messages), in every language.
import { defaultLang, languages, money, pageText, text, type Item } from "./content"; import { KEY, isStatus } from "./orders";
export { phoneNumber, pretty } from "./phone";
import { phoneNumber } from "./phone";

// The shop's own WhatsApp number, set in one place only: admin, Page text, WhatsApp messages, "Your WhatsApp number".
// The chat button, the Contact page, the "tell me when it is back" buttons and the WhatsApp social link all use it.
export const shopNumber = () => phoneNumber(pageText("whatsapp", defaultLang().code).number || "");
// A social link to WhatsApp (a wa.me link, or the WhatsApp entry left without a link) always opens the shop's number.
export function socialUrl(s: Item): string {
  const url = String(s.data.url || ""), n = shopNumber();
  const wa = /^(https?:\/\/)?(wa\.me|(api|chat|www)\.whatsapp\.com)\b/i.test(url) || (!url && /whatsapp/i.test(text(`item.${s.id}.name`, "en")));
  return wa && n ? `https://wa.me/${n.slice(1)}` : url;
}
export const waLink = (phone: string, msg: string) => `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;
// An empty {delivery} or {details} leaves no gap behind.
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m)).replace(/\n{3,}/g, "\n\n");

// The confirmation message, the message for the order's current status, the review request (after delivery) and the
// payment messages (orders paid by transfer), in the language the customer ordered in. They go to the customer's
// WhatsApp number when it is different from their phone number.
export function orderLinks(o: Record<string, any>, root: string) {
  const c = JSON.parse(o.customer); const to = phoneNumber(String(c.whatsapp || c.phone || "")); if (!to) return null;
  const lang = String(o.lang), t = pageText("whatsapp", lang), ui = pageText("ui", lang), track = pageText("track", lang), T = (k: string) => track[k] ?? "";
  const items = (JSON.parse(o.lines) as any[]).map((l) => `• ${l.qty} × ${l.name}${l.size ? ` ${l.size}` : ""}${(l.pack ?? 1) > 1 ? ` (${ui.bottles.replace("{n}", String(l.pack))})` : ""}`).join("\n");
  const v: Record<string, string> = { name: String(c.fullName ?? "").split(/\s+/)[0] ?? "", order: o.ref, items, total: money(o.total, lang) ?? ui.tbd, link: `${root}/${lang}/track?${new URLSearchParams({ ref: o.ref, ...(c.phone ? { phone: String(c.phone).replace(/[^\d+]/g, "") } : {}) })}`, brand: pageText("site", lang).brand };
  // {delivery}: where the order goes, so the customer can correct it. The number stays left to right inside Urdu or Arabic.
  const num = String(c.whatsapp || c.phone), rtl = languages().find((l) => l.code === lang)?.dir === "rtl";
  const delivery = [`${ui.waNumber}: ${rtl ? `\u2066${num}\u2069` : num}`, `${pageText("cart", lang).address}: ${[c.address, c.area, c.city, c.postalCode].filter(Boolean).join(rtl ? "، " : ", ")}`, c.landmark && `${ui.landmark}: ${c.landmark}`].filter(Boolean).join("\n");
  // a cancelled order whose payment was rejected says why it was cancelled
  const st = isStatus(o.status) ? o.status : "new", k = KEY[st], why = st === "cancelled" && (o.paystatus === "unclear" || o.paystatus === "missing") ? "dCancelledPay" : `d${k}`;
  const details = [T(why), o.courier && `${T("courier")}: ${o.courier}`, o.tracking && `${T("tracking")}: ${o.tracking}`, o.link, o.note].filter(Boolean).join("\n");
  return { to, placed: waLink(to, fill(t.msgPlaced, { ...v, delivery })), update: waLink(to, fill(t.msgUpdate, { ...v, delivery: st === "delivered" || st === "cancelled" ? "" : delivery, status: T(`s${k}`), details })), review: waLink(to, fill(t.msgReview, v)),
    payOk: waLink(to, fill(t.msgPayOk, v)), payUnclear: waLink(to, fill(t.msgPayUnclear, v)), payMissing: waLink(to, fill(t.msgPayMissing, v)) };
}
