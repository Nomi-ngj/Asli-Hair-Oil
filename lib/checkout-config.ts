// Shared by the checkout form (in the browser), the order check and the admin. Name, mobile number, country and city are not
// here: every order needs them, for the call, the shipping fee and order tracking.
export const FIELD_KEYS = ["whatsapp", "email", "area", "address", "postalCode"] as const;
export type FieldKey = (typeof FIELD_KEYS)[number];
export type CheckoutConfig = Record<FieldKey, { show: boolean; req: boolean }> & { noHouse: boolean };
export const FIXED_DEFAULTS: CheckoutConfig = {
  whatsapp: { show: true, req: true }, email: { show: true, req: false }, area: { show: true, req: true }, address: { show: true, req: true }, postalCode: { show: true, req: false },
  noHouse: true, // the "I don't have a house number" tick box
};
// name: the form field. own: the label in the shop's own language, saved on the order.
export type Extra = { id: number; name: string; label: string; own: string; hint: string; kind: "text" | "long" | "number" | "choice" | "tick"; place: "customer" | "delivery"; req: boolean; options: { value: string; label: string }[] };
