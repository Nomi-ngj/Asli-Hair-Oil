// Receives visit events from the site (page views, cart adds, checkouts, orders). See lib/analytics.ts.
import { clean, record, TYPES } from "@/lib/analytics"; import { limited } from "@/lib/limit"; import { languages } from "@/lib/content"; import { currentAdmin } from "@/lib/auth";
export async function POST(req: Request) {
  const ok = new Response(null, { status: 204 });
  try {
    const text = await req.text(); if (text.length > 4000 || (await limited("track", 600))) return ok;
    const j = JSON.parse(text); const type = String(j?.type); if (!(TYPES as readonly string[]).includes(type)) return ok;
    const vid = String(j.vid ?? ""); if (!/^[a-z0-9]{8,40}$/i.test(vid)) return ok;
    if (await currentAdmin()) return ok; // your own visits while signed in to admin are not counted
    if (/bot|crawl|spider|slurp|preview|headless|lighthouse/i.test(req.headers.get("user-agent") ?? "")) return ok;
    const lang = languages().some((l) => l.code === j.lang) ? String(j.lang) : "";
    const num = (v: unknown) => (typeof v === "number" && isFinite(v) && v >= 0 && v < 1e9 ? v : null);
    record({ vid, type, path: String(j.path ?? "").slice(0, 200), lang, device: j.device === "mobile" || j.device === "tablet" ? j.device : "desktop", product: Number.isInteger(j.product) ? j.product : null, value: num(j.value), oref: String(j.oref ?? "").slice(0, 20), src: clean(j.src) });
  } catch {}
  return ok;
}
