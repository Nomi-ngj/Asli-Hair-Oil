import "server-only";
import { items, pageText, settings } from "./content"; import { ship } from "./shipping"; import { HEX, rgb } from "./theme-defaults";
// The moving lines above the header. Each one is an item in admin (Header and footer, Sliders) with its own text, colours and
// Show or Hide. {amount} and {n} always come from Shipping in admin, so a slider can never promise free delivery the
// checkout does not give: while the rule it talks about is not set, it is not shown.
export const SLIDER = "slider.on";
// The switch for all sliders together. On until it is turned off in admin.
export const sliderOn = () => settings()[SLIDER] !== "off";
export type Slide = { id: number; text: string; colors: { background: string; color: string }; shown: boolean; why: string };
// why: for admin, the reason a slider that is set to Show is not on the site ("" when nothing stops it).
export function allSlides(lang: string): Slide[] {
  const s = ship(), cur = pageText("cart", lang).currency, every = s.freeFrom === 0 || s.freeBottles === 1;
  const color = (v: unknown, theme: string) => typeof v === "string" && HEX.test(v) ? `rgb(${rgb(v)})` : `rgb(var(--c-${theme}))`; // empty: follows the theme
  return items("slider", lang, true).map((i) => {
    const raw = i.t("text"), rule = i.data.rule, amount = rule === "amount" || raw.includes("{amount}"), bottles = rule === "bottles" || raw.includes("{n}");
    const why = !raw ? "it has no text" : rule === "every" && !every ? "not every order has free delivery in Shipping" : (amount || bottles) && every ? "Shipping gives free delivery on every order" : amount && s.freeFrom === null ? "no order amount for free delivery is set in Shipping" : bottles && s.freeBottles === null ? "no number of bottles for free delivery is set in Shipping" : "";
    const text = raw.replaceAll("{amount}", s.freeFrom === null ? "{amount}" : `${cur} ${s.freeFrom.toLocaleString("en-PK")}`).replaceAll("{n}", String(s.freeBottles ?? "{n}"));
    return { id: i.id, text, colors: { background: color(i.data.back, "light-secondary"), color: color(i.data.ink, "light-on-secondary") }, shown: !!i.published && !why, why };
  });
}
export const slides = (lang: string) => sliderOn() ? allSlides(lang).filter((s) => s.shown) : [];
