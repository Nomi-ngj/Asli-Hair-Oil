import "server-only";
import { db } from "./db"; import { settings } from "./content";
import { COLORS, DEFAULT_FONTS, DEFAULT_SCALE, HEX, rgb } from "./theme-defaults";
import { BUILTIN } from "./fonts";
export type ThemeValues = { colors: Record<string, string>; fonts: typeof DEFAULT_FONTS; scale: number };
export function theme(): ThemeValues {
  let s: any = {}; try { s = JSON.parse(settings().theme ?? "{}"); } catch {}
  return { colors: Object.fromEntries(COLORS.map((c) => [c.key, HEX.test(s.colors?.[c.key]) ? s.colors[c.key] : c.value])), fonts: { ...DEFAULT_FONTS, ...s.fonts }, scale: Number(s.scale) || DEFAULT_SCALE };
}
export function customFonts() { return db().prepare("select * from fonts order by name").all() as { id: number; name: string; file: string }[]; }
export function fontNames() { return [...Object.keys(BUILTIN), ...customFonts().map((f) => f.name)]; }
const stack = (n: string, kind: "serif" | "sans-serif" | "monospace") => BUILTIN[n] ? `var(${BUILTIN[n]}), ${kind}` : customFonts().some((f) => f.name === n) ? `"${n}", ${kind}` : kind;
export function themeCss(lang?: { heading: string | null; body: string | null }) {
  const t = theme(); const body = lang?.body || t.fonts.body; const heading = lang?.heading || t.fonts.heading;
  const faces = customFonts().map((f) => `@font-face{font-family:"${f.name}";src:url("/media/${f.file}");font-display:swap}`).join("");
  return `${faces}:root{${COLORS.map((c) => `--c-${c.key}:${rgb(t.colors[c.key])}`).join(";")};--f-heading:${stack(heading, "serif")};--f-body:${stack(body, "sans-serif")};--f-mono:${stack(lang?.body || t.fonts.mono, "monospace")};--text-scale:${t.scale / 100};--lh:${/Nastaliq/.test(body) ? 1.55 : 1}}`;
}
