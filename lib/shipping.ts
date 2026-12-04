import "server-only";
import { settings } from "./content"; import { AREAS, CITIES } from "./cities";
export type City = { name: string; lat: number; lng: number };
// bands: first row whose km covers the distance wins; "beyond" is for anything further. null fee = to be confirmed.
export type Ship = { from: string; address: string; freeFrom: number | null; bands: { km: number; fee: number }[]; beyond: number | null };
export const START: Ship = { from: "", address: "", freeFrom: null, bands: [{ km: 30, fee: 150 }, { km: 300, fee: 200 }, { km: 700, fee: 250 }], beyond: 300 };
const json = <T,>(k: string, d: T): T => { try { const v = settings()[k]; return v ? JSON.parse(v) : d; } catch { return d; } };
export const ship = (): Ship => json("shipping", START);
export const cities = (): City[] => json("cities", CITIES.map(([name, lat, lng]) => ({ name, lat, lng }))).sort((a, b) => a.name.localeCompare(b.name));
// Saved lists win over the starting ones, city by city.
export const areas = (): Record<string, string[]> => ({ ...AREAS, ...json<Record<string, string[]>>("areas", {}) });
// Straight line, plus 25% because roads bend.
export function km(a: City, b: City) {
  const r = Math.PI / 180, h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 1.25);
}
export function quotes() {
  const s = ship(), all = cities(), from = all.find((c) => c.name === s.from);
  return all.map((c) => { const d = from ? km(from, c) : null; return { name: c.name, km: d, fee: d === null ? null : s.bands.find((b) => d <= b.km)?.fee ?? s.beyond }; });
}
// null = to be confirmed (city not listed, or no dispatch city yet)
export function feeFor(city: string, subtotal: number | null) {
  const s = ship(); const fee = quotes().find((q) => q.name === city)?.fee ?? null;
  return fee !== null && s.freeFrom !== null && subtotal !== null && subtotal >= s.freeFrom ? 0 : fee;
}
