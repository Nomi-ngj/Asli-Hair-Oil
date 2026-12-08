// Shared by the checkout (in the browser) and the server, so both work out the same discount.
export type Rule = { code: string; kind: "percent" | "fixed"; amount: number; min: number | null };
export type CodeError = "bad" | "expired" | "used" | "first" | "min";
export const norm = (s: string) => s.trim().toUpperCase().replace(/\s+/g, "");
// Never more than the products cost. Delivery is not discounted.
export const discountOf = (r: Rule, subtotal: number) => Math.max(0, Math.min(subtotal, Math.round(r.kind === "percent" ? (subtotal * Math.min(100, r.amount)) / 100 : r.amount)));
