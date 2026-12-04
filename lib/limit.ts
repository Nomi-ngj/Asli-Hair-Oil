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
