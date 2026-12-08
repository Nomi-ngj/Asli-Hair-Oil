import "server-only";
import { cache } from "react";
import { db } from "./db"; import { defaultLang } from "./content"; import { countryIn, flag } from "./places-data";
// Countries, cities and areas, managed in admin under Countries and places. Names are kept in every language;
// a missing name falls back to the built-in country name (countries) or the English name (cities, areas).
export type Country = { code: string; dial: string; phone: number; ship: number; names: Record<string, string> };
export type CityRow = { id: number; country: string; name: string; lat: number | null; lng: number | null; names: Record<string, string> };
export type AreaRow = { id: number; city: number; name: string; names: Record<string, string> };
const parse = (s: string) => { try { return JSON.parse(s) as Record<string, string>; } catch { return {}; } };
export const allCountries = cache(() => (db().prepare("select * from countries").all() as (Omit<Country, "names"> & { names: string })[]).map((c) => ({ ...c, names: parse(c.names) })));
export const allCities = cache(() => (db().prepare("select * from cities").all() as (Omit<CityRow, "names"> & { names: string })[]).map((c) => ({ ...c, names: parse(c.names) })));
export const allAreas = cache(() => (db().prepare("select * from areas").all() as (Omit<AreaRow, "names"> & { names: string })[]).map((a) => ({ ...a, names: parse(a.names) })));
export const countryName = (c: Pick<Country, "code" | "names">, lang: string) => c.names[lang] || countryIn(c.code, lang) || c.names[defaultLang().code] || c.names.en || c.code;
export const placeName = (p: { name: string; names: Record<string, string> }, lang: string) => p.names[lang] || p.names[defaultLang().code] || p.name;
const sorter = (lang: string) => { const col = new Intl.Collator(lang); return (a: { label: string }, b: { label: string }) => col.compare(a.label, b.label); };
// The calling codes customers can choose at checkout: Pakistan first (when it is on), then A to Z in their language.
export const DEFAULT_DIAL = "PK";
export function dialList(lang: string) {
  const list = allCountries().filter((c) => c.phone).map((c) => ({ code: c.code, dial: c.dial, flag: flag(c.code), label: countryName(c, lang), alt: countryName(c, "en") })).sort(sorter(lang));
  const i = list.findIndex((c) => c.code === DEFAULT_DIAL); if (i > 0) list.unshift(...list.splice(i, 1)); return list;
}
export const dialOf = (code: string) => allCountries().find((c) => c.code === code && c.phone)?.dial ?? null;
// The countries you deliver to, each with its cities and their areas, in the customer's language.
export function shipList(lang: string) {
  const areas = new Map<number, { name: string; label: string }[]>(); for (const a of allAreas()) { const l = areas.get(a.city) ?? []; l.push({ name: a.name, label: placeName(a, lang) }); areas.set(a.city, l); }
  return allCountries().filter((c) => c.ship).map((c) => ({ code: c.code, label: countryName(c, lang), cities: allCities().filter((x) => x.country === c.code).map((x) => ({ id: x.id, name: x.name, label: placeName(x, lang), areas: (areas.get(x.id) ?? []).sort(sorter(lang)) })).sort(sorter(lang)) })).sort((a, b) => (a.code === DEFAULT_DIAL ? -1 : b.code === DEFAULT_DIAL ? 1 : sorter(lang)(a, b)));
}
