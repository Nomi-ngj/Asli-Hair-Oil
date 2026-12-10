import "server-only";
// Next to the buy buttons: what delivery costs, and the shop's promises (cash on delivery, delivery time, returns).
// The wording is under Page text, Buttons, menus and messages. An empty text is not shown.
import { Banknote, RotateCcw, Truck } from "lucide-react";
import { pageText } from "@/lib/content"; import { shipLine } from "@/lib/shipping";
export function Trust({ lang, dark }: { lang: string; dark?: boolean }) {
  const ui = pageText("ui", lang), ship = shipLine(lang);
  const list = [[Truck, ship], [Banknote, ui.trust1], [Truck, ui.trust2], [RotateCcw, ui.trust3]] as const;
  return <ul className={`flex flex-col gap-1.5 font-body text-body-sm ${dark ? "opacity-90" : "text-light-on-surface-variant"}`}>{list.filter(([, t]) => t?.trim()).map(([I, t], i) => <li key={i} className="flex items-start gap-2"><I size={16} className={`shrink-0 mt-0.5 ${dark ? "text-light-secondary" : "text-light-tertiary"}`} aria-hidden />{t}</li>)}</ul>;
}
