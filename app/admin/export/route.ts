import { currentAdmin } from "@/lib/auth"; import { defaultLang, languages, rawTexts } from "@/lib/content"; import { allTexts } from "@/lib/admin-view";
export const dynamic = "force-dynamic";
// Downloads {key: value}. Missing translations are empty so they can be filled in.
export async function GET(req: Request) {
  if (!(await currentAdmin())) return new Response("Sign in first", { status: 401 });
  const code = new URL(req.url).searchParams.get("lang");
  if (code === "template") return file(Object.fromEntries(allTexts().map((x) => [x.key, ""])), "template");
  const l = languages().find((x) => x.code === code); if (!l) return new Response("Not found", { status: 404 });
  const r = rawTexts(l.code); const out = Object.fromEntries(allTexts().map((x) => [x.key, l.code === defaultLang().code ? x.base : r.get(x.key) ?? ""]));
  // ?missing=1: only the texts that have no translation yet
  if (new URL(req.url).searchParams.get("missing")) return file(Object.fromEntries(Object.entries(out).filter(([, v]) => !v)), `${l.code}-missing`);
  return file(out, l.code);
}
const file = (o: object, name: string) => new Response(JSON.stringify(o, null, 2), { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="asli-${name}.json"`, "Cache-Control": "no-store" } });
