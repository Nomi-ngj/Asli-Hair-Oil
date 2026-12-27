import "server-only";
// The visitor activity log: what each visitor opened and tapped, in order, to find out what went wrong when a customer
// reports a problem. What people type is never sent or stored, only which field they filled in.
import { db } from "./db"; import { codeOf } from "./visitor";
export const STEP_TYPES = ["view", "tap", "field", "add", "qty", "lowered", "remove", "checkout", "missing", "review", "order", "failed", "code", "codebad", "error", "back", "return"] as const;
export type StepData = { label?: string; id?: number; pack?: number; qty?: number };
export type Step = { id: number; at: string; code: string; type: string; path: string; device: string; lang: string; admin: number; data: string };
export const KEEP_DAYS = 60;
export type StepIn = { type: string; path: string; ago: number; data: StepData };
// Long numbers and email addresses are blanked, in case one ever ends up in a button or an error message.
const safe = (s: string) => s.replace(/\S+@\S+/g, "…").replace(/\+?\d[\d\s-]{6,}\d/g, "…");
export function cleanStep(x: any): StepIn | null {
  if (!x || !(STEP_TYPES as readonly string[]).includes(x.type)) return null;
  const n = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < 1e7 ? (v as number) : undefined);
  return { type: x.type, path: String(x.path ?? "").split(/[?#]/)[0].slice(0, 200), ago: typeof x.ago === "number" && x.ago > 0 ? Math.min(x.ago, 600_000) : 0,
    data: { label: typeof x.label === "string" && x.label ? (x.type === "order" ? x.label : safe(x.label)).slice(0, 200) : undefined, id: n(x.id), pack: n(x.pack), qty: n(x.qty) } };
}
export function saveSteps(vid: string, device: string, lang: string, admin: boolean, list: StepIn[]) {
  const put = db().prepare("insert into steps(at,code,type,path,device,lang,admin,data) values(?,?,?,?,?,?,?,?)"); const code = codeOf(vid), now = Date.now();
  db().transaction(() => { for (const s of list) put.run(new Date(now - s.ago).toISOString().slice(0, 19).replace("T", " "), code, s.type, s.path, device, lang, admin ? 1 : 0, JSON.stringify(s.data)); }).immediate();
  if (Math.random() < 0.01) db().prepare(`delete from steps where at < datetime('now','-${KEEP_DAYS} days')`).run();
}
