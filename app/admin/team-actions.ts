"use server";
import { redirect } from "next/navigation";
import { hashPassword, requireSuper, roles, type Role } from "@/lib/auth";
// Team page: only a super admin may add, change or remove admin accounts, or change anyone's role.
// Every action checks that on the server, so a moderator cannot call them even with a hand-made request.
const str = (f: FormData, k: string, max = 200) => { const v = f.get(k); return typeof v === "string" ? v.trim().slice(0, max) : ""; };
const BACK = "/admin/team";
const go = (msg: string, bad = false): never => redirect(`${BACK}?${bad ? "error" : "ok"}=${encodeURIComponent(msg)}`);
const NO = "Only a super admin can manage the team.";
const roleOf = (f: FormData): Role | null => { const r = str(f, "role"); return r === "super" || r === "moderator" ? r : null; };
const EMAIL = /^\S+@\S+\.\S+$/;
const supers = () => (roles().prepare("select count(*) n from admins where role='super'").get() as { n: number }).n;

export async function addMember(f: FormData) {
  await requireSuper(BACK, NO); const d = roles();
  const email = str(f, "email").toLowerCase(), name = str(f, "name", 80), role = roleOf(f), p = String(f.get("password") ?? "");
  if (!EMAIL.test(email)) go("Enter a correct email.", true); if (!role) go("Choose a role.", true);
  if (p.length < 10 || p.length > 200) go("Use a password with at least 10 characters.", true);
  if (d.prepare("select 1 from admins where email=?").get(email)) go("Someone with that email is already on the team.", true);
  d.prepare("insert into admins(email,hash,role,name) values(?,?,?,?)").run(email, hashPassword(p), role, name);
  go(`${name || email} added as ${role === "super" ? "super admin" : "moderator"}. Give them the email and password to sign in.`);
}

export async function saveMember(f: FormData) {
  const me = await requireSuper(BACK, NO); const d = roles(); const id = Number(str(f, "id"));
  const m = d.prepare("select id,email,role from admins where id=?").get(id) as { id: number; email: string; role: Role } | undefined; if (!m) go("That account no longer exists.", true);
  const email = str(f, "email").toLowerCase(), name = str(f, "name", 80), role = roleOf(f), p = String(f.get("password") ?? "");
  if (!EMAIL.test(email)) go("Enter a correct email.", true); if (!role) go("Choose a role.", true);
  if (d.prepare("select 1 from admins where email=? and id!=?").get(email, id)) go("Someone else on the team has that email.", true);
  if (m!.role === "super" && role !== "super" && supers() <= 1) go("There must always be at least one super admin.", true);
  if (m!.id === me.id && role !== "super") go("You cannot take away your own super admin access. Ask another super admin.", true);
  if (p && (p.length < 10 || p.length > 200)) go("A new password needs at least 10 characters.", true);
  d.transaction(() => {
    d.prepare("update admins set email=?, name=?, role=? where id=?").run(email, name, role, id);
    // a new password signs them out everywhere (but not you, when you change your own here)
    if (p) { d.prepare("update admins set hash=? where id=?").run(hashPassword(p), id); if (id !== me.id) d.prepare("delete from sessions where admin_id=?").run(id); }
  })();
  go(p && id !== me.id ? "Saved. They were signed out and must use the new password." : "Saved");
}

export async function removeMember(f: FormData) {
  const me = await requireSuper(BACK, NO); const d = roles(); const id = Number(str(f, "id"));
  const m = d.prepare("select id,email,role from admins where id=?").get(id) as { id: number; email: string; role: Role } | undefined; if (!m) go("That account no longer exists.", true);
  if (m!.id === me.id) go("You cannot remove your own account.", true);
  if (m!.role === "super" && supers() <= 1) go("There must always be at least one super admin.", true);
  d.transaction(() => { d.prepare("delete from sessions where admin_id=?").run(id); d.prepare("delete from admins where id=?").run(id); })();
  go(`${m!.email} was removed and signed out.`);
}
