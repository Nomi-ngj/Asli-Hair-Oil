import { requireSuper, roles, type Role } from "@/lib/auth"; import { Note, Title, type SP } from "@/lib/admin-view"; import { Danger } from "@/components/admin"; import { addMember, removeMember, saveMember } from "../../team-actions";
type M = { id: number; email: string; name: string; role: Role };
const ROLES: [Role, string][] = [["moderator", "Moderator: can add and change content and orders, cannot delete or manage the team"], ["super", "Super admin: can do everything, including deleting and managing the team"]];
const RolePick = ({ v }: { v?: Role }) => <label className="lbl">Role<select name="role" defaultValue={v ?? "moderator"} className="field mt-1">{ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>;
export default async function P({ searchParams }: { searchParams: SP }) {
  const me = await requireSuper("/admin", "Only a super admin can open the Team page.");
  const list = roles().prepare("select id,email,name,role from admins order by role='super' desc, lower(coalesce(nullif(name,''),email))").all() as M[];
  return <><Title help="Each person signs in with their own email and password. Moderators can add, view and change content and orders, but cannot delete anything or see this page.">Team and access</Title><Note sp={await searchParams} />
    <div className="flex flex-col gap-4">{list.map((m) => <section key={m.id} className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3"><h2 className="font-headline text-headline-sm">{m.name || m.email}{m.id === me.id && <span className="text-body-sm font-body"> (you)</span>}</h2><span className={`text-label-md font-label uppercase tracking-widest px-2 py-0.5 rounded-sm ${m.role === "super" ? "bg-light-primary text-light-on-primary" : "bg-light-surface border border-light-outline-variant"}`}>{m.role === "super" ? "Super admin" : "Moderator"}</span></div>
      <form action={saveMember} className="grid sm:grid-cols-2 gap-4"><input type="hidden" name="id" value={m.id} />
        <label className="lbl">Name<input name="name" defaultValue={m.name} maxLength={80} className="field mt-1" /></label>
        <label className="lbl">Email (used to sign in)<input name="email" type="email" defaultValue={m.email} required className="field mt-1" /></label>
        {m.id === me.id ? <p className="text-body-sm self-end">You are a super admin. Another super admin can change your role.</p> : <RolePick v={m.role} />}{m.id === me.id && <input type="hidden" name="role" value="super" />}
        <label className="lbl">New password (leave empty to keep it)<input name="password" type="password" minLength={10} autoComplete="new-password" className="field mt-1" /></label>
        <div className="sm:col-span-2 flex flex-wrap items-center gap-4"><button className="btn">Save</button></div>
      </form>
      {m.id !== me.id && <form action={removeMember} className="mt-3"><input type="hidden" name="id" value={m.id} /><Danger ask={`Remove ${m.name || m.email}? They will be signed out and can no longer sign in.`}>Remove from team</Danger></form>}
    </section>)}
    <section className="card p-5"><h2 className="font-headline text-headline-sm mb-3">Add a person</h2>
      <form action={addMember} className="grid sm:grid-cols-2 gap-4">
        <label className="lbl">Name<input name="name" maxLength={80} className="field mt-1" /></label>
        <label className="lbl">Email (used to sign in)<input name="email" type="email" required autoComplete="off" className="field mt-1" /></label>
        <RolePick />
        <label className="lbl">Password (10 or more characters)<input name="password" type="password" minLength={10} required autoComplete="new-password" className="field mt-1" /></label>
        <div className="sm:col-span-2"><button className="btn">Add to team</button></div>
      </form></section></div></>;
}
