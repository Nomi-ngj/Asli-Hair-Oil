import "server-only";
import { pageText, settings } from "./content"; import { allCities } from "./places";
// Cities come from Countries and places in admin. name is the English name, saved on orders.
export type City = { id: number; name: string; country: string; lat: number | null; lng: number | null };
// bands: first row whose km covers the distance wins; "beyond" is for anything further. null fee = to be confirmed.
// mode "flat": one fee for every city. mode "distance": the bands below. mode "perkm": the distance times perKm, and at least minFee.
// freeBottles: free delivery when the order has at least this many bottles (2 = every 2- and 3-bottle pack).
export type Ship = { from: string; address: string; freeFrom: number | null; freeBottles: number | null; mode: "distance" | "flat" | "perkm"; flat: number | null; perKm: number | null; minFee: number | null; bands: { km: number; fee: number; rate?: number }[]; beyond: number | null };
export const START: Ship = { from: "", address: "", freeFrom: null, freeBottles: 2, mode: "flat", flat: 250, perKm: null, minFee: null, bands: [{ km: 30, fee: 150 }, { km: 300, fee: 200 }, { km: 700, fee: 250 }], beyond: 300 };
const json = <T,>(k: string, d: T): T => { try { const v = settings()[k]; return v ? JSON.parse(v) : d; } catch { return d; } };
// Older saved settings have no mode yet: they keep working by distance, as before.
export const ship = (): Ship => { const s = json<Partial<Ship>>("shipping", START); return { ...START, mode: "distance", freeBottles: null, ...s } as Ship; };
export const cities = (): City[] => allCities().map(({ id, name, country, lat, lng }) => ({ id, name, country, lat, lng })).sort((a, b) => a.name.localeCompare(b.name));
// Straight line, plus 25% because roads bend.
export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180, h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 1.25);
}
export function quotes() {
  const s = ship(), all = cities(), from = all.find((c) => c.name === s.from && c.country === "PK") ?? all.find((c) => c.name === s.from);
  return all.map((c) => { const d = from && from.lat !== null && from.lng !== null && c.lat !== null && c.lng !== null ? km({ lat: from.lat, lng: from.lng }, { lat: c.lat, lng: c.lng }) : null; return { id: c.id, name: c.name, country: c.country, km: d, fee: s.mode === "flat" ? s.flat : s.mode === "perkm" ? (d === null || s.perKm === null ? null : Math.max(Math.round(d * s.perKm), s.minFee ?? 0)) : d === null ? null : s.bands.find((b) => d <= b.km)?.fee ?? s.beyond }; });
}
// null = to be confirmed (city not listed, or no dispatch city yet)
export const isFree = (s: Pick<Ship, "freeFrom" | "freeBottles">, subtotal: number | null, bottles: number) => (s.freeBottles !== null && bottles >= s.freeBottles) || (s.freeFrom !== null && subtotal !== null && subtotal >= s.freeFrom);
export function feeFor(city: string, subtotal: number | null, bottles: number, country = "PK") {
  const s = ship(); if (isFree(s, subtotal, bottles)) return 0; return quotes().find((q) => q.name === city && q.country === country)?.fee ?? (s.mode === "flat" ? s.flat : null);
}
// For the product page: what delivery costs, before a city is chosen. The lowest and highest fee of one country's cities
// (Pakistan: the line says "anywhere in Pakistan"; other countries' fees show at checkout).
export function shipSummary(country = "PK") { const s = ship(), all = quotes(), mine = all.filter((q) => q.country === country), fees = (mine.length ? mine : all).map((q) => q.fee).filter((f): f is number => f !== null); return { freeBottles: s.freeBottles, freeFrom: s.freeFrom, min: fees.length ? Math.min(...fees) : null, max: fees.length ? Math.max(...fees) : null }; }
// The delivery line next to the buy buttons, in one language: free delivery, then the fee or the lowest to highest fee.
// The wording is under Page text, Buttons, menus and messages (shipFree, shipFreeOver, shipFlat, shipRange).
export function shipLine(lang: string, country = "PK") {
  const ui = pageText("ui", lang), cur = pageText("cart", lang).currency, s = shipSummary(country), $ = (n: number) => `${cur} ${n.toLocaleString("en-PK")}`;
  const fee = s.min === null ? "" : s.min === s.max ? ui.shipFlat.replace("{amount}", $(s.min)) : ui.shipRange.replace("{min}", $(s.min)).replace("{max}", $(s.max!));
  return [s.freeBottles !== null && s.freeBottles > 1 ? ui.shipFree.replace("{n}", String(s.freeBottles)) : "", s.freeFrom !== null ? ui.shipFreeOver.replace("{amount}", $(s.freeFrom)) : "", fee].filter(Boolean).join(" · ");
}
