// Payment of an order that was paid by transfer (bank, Easypaisa, JazzCash): the customer uploads a screenshot and
// you check it. Orders paid on delivery have no payment status ("").
export const PAY = ["pending", "verified", "unclear", "missing"] as const;
export type PayStatus = (typeof PAY)[number];
export const isPay = (s: unknown): s is PayStatus => typeof s === "string" && (PAY as readonly string[]).includes(s);
// Names in admin
export const PAY_NAMES: Record<PayStatus, string> = { pending: "Screenshot waiting for you to check", verified: "Payment received", unclear: "Rejected: screenshot fake or unclear", missing: "Rejected: payment not received" };
// What the customer sees on the tracking page (page.track.<key>)
export const PAY_KEY: Record<PayStatus, string> = { pending: "payPending", verified: "payVerified", unclear: "payUnclear", missing: "payMissing" };
