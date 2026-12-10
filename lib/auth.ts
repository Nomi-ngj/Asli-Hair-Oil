import "server-only";
import crypto from "node:crypto"; import { cookies } from "next/headers"; import { redirect } from "next/navigation"; import { cache } from "react"; import { db } from "./db";
const COOKIE = "asli_admin"; const sha = (t: string) => crypto.createHash("sha256").update(t).digest("hex");
export function hashPassword(p: string) { const salt = crypto.randomBytes(16); return salt.toString("hex") + ":" + crypto.scryptSync(p, salt, 64).toString("hex"); }
export function checkPassword(p: string, h: string) { const [salt, key] = h.split(":"); return crypto.timingSafeEqual(Buffer.from(key, "hex"), crypto.scryptSync(p, Buffer.from(salt, "hex"), 64)); }
export type Role = "super" | "moderator";
export type Admin = { id: number; email: string; name: string; role: Role };
// Two roles. "super" (the owner) can do everything, including deleting things and managing the team.
// "moderator" can add, view and change content and orders, but cannot delete anything or see or change anyone's access.
// The first time this runs, the existing login(s) become super admins, so nobody is locked out. If no super admin is left
// (for example right after the first account is made on /admin/setup), the oldest account becomes one.
let rolesReady = false;
export function roles() {
  const d = db();
  if (!rolesReady) { d.transaction(() => {
    const cols = (d.prepare("pragma table_info(admins)").all() as { name: string }[]).map((c) => c.name);
    if (!cols.includes("role")) { d.exec("alter table admins add column role text not null default 'moderator'"); d.exec("update admins set role='super'"); }
    if (!cols.includes("name")) d.exec("alter table admins add column name text not null default ''");
  }).immediate(); rolesReady = true; }
  if (!d.prepare("select 1 from admins where role='super'").get()) d.prepare("update admins set role='super' where id=(select min(id) from admins) and not exists(select 1 from admins where role='super')").run();
  return d;
}
export const hasAdmin = () => !!roles().prepare("select 1 from admins").get();
export async function startSession(id: number) {
  const token = crypto.randomBytes(32).toString("hex"); const ms = 7 * 864e5; db().prepare("delete from sessions where expires<?").run(Date.now());
  db().prepare("insert into sessions values(?,?,?)").run(sha(token), id, Date.now() + ms);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1", path: "/", maxAge: ms / 1000 });
}
export async function endSession() { const c = await cookies(); const t = c.get(COOKIE)?.value; if (t) db().prepare("delete from sessions where token=?").run(sha(t)); c.delete(COOKIE); }
// The role is read from the database on every request, so a change on the Team page takes effect at once.
export const currentAdmin = cache(async (): Promise<Admin | null> => { const t = (await cookies()).get(COOKIE)?.value; if (!t) return null; const a = roles().prepare("select a.id,a.email,a.name,a.role from sessions s join admins a on a.id=s.admin_id where s.token=? and s.expires>?").get(sha(t), Date.now()) as Admin | undefined; return a ? { ...a, role: a.role === "super" ? "super" : "moderator" } : null; });
export async function requireAdmin() { const a = await currentAdmin(); if (!a) redirect("/admin/login"); return a; }
export const isSuper = async () => (await currentAdmin())?.role === "super";
// For anything a moderator may not do: deleting, and the Team page. Sends a moderator back to `back` with a message.
export async function requireSuper(back = "/admin", msg = "Only a super admin can delete things. Ask a super admin to do it.") {
  const a = await requireAdmin(); if (a.role !== "super") redirect(`${back}${back.includes("?") ? "&" : "?"}error=${encodeURIComponent(msg)}`); return a;
}
