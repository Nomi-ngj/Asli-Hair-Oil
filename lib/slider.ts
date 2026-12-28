import "server-only";
import { pageText, settings } from "./content"; import { ship } from "./shipping"; import { HEX, rgb } from "./theme-defaults";
// The moving free delivery line above the header. Its amounts always come from Shipping in admin, so it can never promise
// something the checkout does not give. Wording and colours: admin, Header and footer, Free delivery slider.
export const SLIDER = "slider.on";
// On until it is turned off in admin.
export const sliderOn = () => settings()[SLIDER] !== "off";
// One line for each free delivery rule set in Shipping. No rule: no lines, and the slider is not shown.
export function sliderLines(lang: string): string[] {
  const s = ship(), t = pageText("slider", lang), cur = pageText("cart", lang).currency;
  if (s.freeFrom === 0 || s.freeBottles === 1) return [t.every].filter(Boolean);
  return [s.freeFrom !== null ? t.amount.replaceAll("{amount}", `${cur} ${s.freeFrom.toLocaleString("en-PK")}`) : "", s.freeBottles !== null ? t.bottles.replaceAll("{n}", String(s.freeBottles)) : ""].filter(Boolean);
}
// A colour left empty in admin follows the theme.
export function sliderColors() {
  const s = settings(), c = (name: string, theme: string) => { const v = s[`page.slider.${name}`] ?? ""; return HEX.test(v) ? `rgb(${rgb(v)})` : `rgb(var(--c-${theme}))`; };
  return { background: c("back", "light-secondary"), color: c("ink", "light-on-secondary") };
}
