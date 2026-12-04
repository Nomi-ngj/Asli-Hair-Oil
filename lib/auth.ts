import "server-only";
import crypto from "node:crypto"; import { cookies } from "next/headers"; import { redirect } from "next/navigation"; import { cache } from "react"; import { db } from "./db";
const COOKIE = "asli_admin"; const sha = (t: string) => crypto.createHash("sha256").update(t).digest("hex");
export function hashPassword(p: string) { const salt = crypto.randomBytes(16); return salt.toString("hex") + ":" + crypto.scryptSync(p, salt, 64).toString("hex"); }
export function checkPassword(p: string, h: string) { const [salt, key] = h.split(":"); return crypto.timingSafeEqual(Buffer.from(key, "hex"), crypto.scryptSync(p, Buffer.from(salt, "hex"), 64)); }
export const hasAdmin = () => !!db().prepare("select 1 from admins").get();
export async function startSession(id: number) {
  const token = crypto.randomBytes(32).toString("hex"); const ms = 7 * 864e5; db().prepare("delete from sessions where expires<?").run(Date.now());
  db().prepare("insert into sessions values(?,?,?)").run(sha(token), id, Date.now() + ms);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1", path: "/", maxAge: ms / 1000 });
}
export async function endSession() { const c = await cookies(); const t = c.get(COOKIE)?.value; if (t) db().prepare("delete from sessions where token=?").run(sha(t)); c.delete(COOKIE); }
export const currentAdmin = cache(async () => { const t = (await cookies()).get(COOKIE)?.value; if (!t) return null; return (db().prepare("select a.id,a.email from sessions s join admins a on a.id=s.admin_id where s.token=? and s.expires>?").get(sha(t), Date.now()) as { id: number; email: string }) ?? null; });
export async function requireAdmin() { const a = await currentAdmin(); if (!a) redirect("/admin/login"); return a; }
