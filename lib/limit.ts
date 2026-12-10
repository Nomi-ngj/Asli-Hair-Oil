import "server-only";
import { headers } from "next/headers";
const g = globalThis as unknown as { __hits?: Map<string, number[]> };
// Simple in-memory limit. Good for one server process.
export async function limited(name: string, max: number, minutes = 10, shared = false) {
  const map = (g.__hits ??= new Map<string, number[]>()); const ip = shared ? "all" : (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const key = `${name}:${ip}`; const now = Date.now(); if (map.size > 5000) map.clear();
  const hits = (map.get(key) ?? []).filter((t) => now - t < minutes * 60000); hits.push(now); map.set(key, hits);
  return hits.length > max;
}
// For limits where only failed tries count (like order lookups with a wrong number or phone):
// waitFor says how many seconds are left before another try is allowed (0: allowed now) without counting it,
// and failed() counts a failed try.
const failKey = async (name: string) => `${name}:${(await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "local"}`;
export async function waitFor(name: string, max: number, minutes = 10) {
  const map = (g.__hits ??= new Map<string, number[]>()); const key = await failKey(name); const now = Date.now();
  const hits = (map.get(key) ?? []).filter((t) => now - t < minutes * 60000); map.set(key, hits);
  return hits.length >= max ? Math.max(1, Math.ceil((hits[hits.length - max] + minutes * 60000 - now) / 1000)) : 0;
}
export async function failed(name: string) {
  const map = (g.__hits ??= new Map<string, number[]>()); if (map.size > 5000) map.clear(); const key = await failKey(name);
  map.set(key, [...(map.get(key) ?? []), Date.now()]);
}
