// Receives the visitor activity log from the site (see components/steps.tsx and lib/steps.ts).
import { cleanStep, saveSteps, type StepIn } from "@/lib/steps"; import { isVid } from "@/lib/visitor"; import { limited } from "@/lib/limit"; import { languages } from "@/lib/content"; import { currentAdmin } from "@/lib/auth";
export async function POST(req: Request) {
  const ok = new Response(null, { status: 204 });
  try {
    if (/bot|crawl|spider|slurp|preview|headless|lighthouse/i.test(req.headers.get("user-agent") ?? "")) return ok;
    const text = await req.text(); if (text.length > 20000 || (await limited("steps", 1200))) return ok; // many phones can share one mobile network address
    const j = JSON.parse(text); if (!isVid(j?.vid) || !Array.isArray(j.steps)) return ok;
    const list = j.steps.slice(0, 40).map(cleanStep).filter(Boolean) as StepIn[]; if (!list.length) return ok;
    // Unlike Analytics, your own visits are kept (marked as yours), so you can try the log yourself.
    saveSteps(j.vid, j.device === "mobile" || j.device === "tablet" ? j.device : "desktop", languages().some((l) => l.code === j.lang) ? j.lang : "", !!(await currentAdmin()), list);
  } catch {}
  return ok;
}
