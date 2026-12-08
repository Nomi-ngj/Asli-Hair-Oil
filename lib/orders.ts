// Order steps, in order. "cancelled" can happen at any step. The words for each step are edited in admin
// (Page text, then Order tracking page), in every language.
export const STEPS = ["new", "confirmed", "packed", "shipped", "out", "delivered"] as const;
export const STATUSES = [...STEPS, "cancelled"] as const;
export type Status = (typeof STATUSES)[number];
export const isStatus = (s: unknown): s is Status => typeof s === "string" && (STATUSES as readonly string[]).includes(s);
// The text keys on the tracking page for each status: name and a short line under it.
export const KEY: Record<Status, string> = { new: "Placed", confirmed: "Confirmed", packed: "Packed", shipped: "Shipped", out: "Out", delivered: "Delivered", cancelled: "Cancelled" };
export type History = { status: Status; at: string }[];
export const digits = (s: string) => s.replace(/\D/g, "").slice(-10);
