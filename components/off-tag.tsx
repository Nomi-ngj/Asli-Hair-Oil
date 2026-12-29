"use client";
import { useSite, fmt } from "./cart"; import { percentOff, saving, type Pack } from "@/lib/packs";
// The discount on bundle packs, worked out from the prices in admin: the full price crossed out, and the tag ("10% OFF").
// The tag's words and colours are in admin (Products, Discount tag). No words there: no tag.
type P = { pack: Pack; single: number; currency: string };
export function WasPrice({ pack, single, currency }: P) {
  if (percentOff(pack, single) < 1) return null;
  return <s className="font-mono text-body-sm tabular-nums whitespace-nowrap opacity-75">{fmt(currency, single * pack.n)}</s>;
}
export function OffTag({ pack, single, currency }: P) {
  const { ui } = useSite(); const off = percentOff(pack, single); if (off < 1 || !ui.offText) return null;
  return <span data-off className="inline-block rounded-full px-2 py-0.5 font-label text-label-sm font-bold whitespace-nowrap" style={{ background: ui.offBack || "rgb(var(--c-light-error))", color: ui.offInk || "rgb(var(--c-light-on-error))" }}>{ui.offText.replaceAll("{percent}", String(off)).replaceAll("{amount}", fmt(currency, saving(pack, single)))}</span>;
}
