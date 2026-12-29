import "server-only";
import { defaultLang, items, settings } from "./content"; import { FIELD_KEYS, FIXED_DEFAULTS, type CheckoutConfig, type Extra } from "./checkout-config";
// The checkout form, as set in admin (Cart and checkout, then Checkout fields): which of the built-in fields are shown and
// required, and the shop's own extra fields. The form and the order check both read it from here, so they always agree.
export function checkoutConfig(): CheckoutConfig {
  let v: Record<string, any> = {}; try { v = JSON.parse(settings()["checkout.fields"] ?? "{}") ?? {}; } catch {}
  const out = { noHouse: typeof v.noHouse === "boolean" ? v.noHouse : FIXED_DEFAULTS.noHouse } as CheckoutConfig;
  for (const k of FIELD_KEYS) { const show = typeof v[k]?.show === "boolean" ? v[k].show : FIXED_DEFAULTS[k].show; out[k] = { show, req: show && (typeof v[k]?.req === "boolean" ? v[k].req : FIXED_DEFAULTS[k].req) }; }
  return out;
}
const lines = (s: string) => s.split("\n").map((x) => x.trim());
// Extra fields in the customer's language. A choice is saved in the shop's own language, so orders read the same for the shop.
// The translated choices are matched line by line, and a missing one shows the shop's own wording.
export function extraFields(lang: string): Extra[] {
  const d = defaultLang().code, own = new Map(items("cofield", d).map((i) => [i.id, i]));
  return items("cofield", lang).map((i) => { const base = own.get(i.id)!, tr = lines(i.t("options"));
    return { id: i.id, name: `x${i.id}`, label: i.t("label"), own: base.t("label"), hint: i.t("hint"), kind: String(i.data.format || "text") as Extra["kind"], place: i.data.place === "delivery" ? "delivery" as const : "customer" as const, req: !!i.data.required,
      options: lines(base.t("options")).map((value, n) => ({ value, label: tr[n] || value })).filter((o) => o.value) }; }).filter((x) => x.label && (x.kind !== "choice" || x.options.length));
}
