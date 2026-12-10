import { requireAdmin } from "@/lib/auth"; import { logout } from "../actions"; import { adminNav } from "@/lib/admin-nav"; import { AdminNav } from "@/components/admin-nav"; import { defaultLang } from "@/lib/content"; import { Leaf } from "@/components/ui";
export default async function L({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin(); const a = "block px-3 py-1.5 rounded-sm hover:bg-light-on-primary/10";
  // Team and access is only for super admins (the page and its actions check this too).
  const sections = adminNav().map((s) => s.title === "You" ? { ...s, items: me.role === "super" ? [...s.items, { href: "/admin/team", label: "Team and access" }] : s.items } : s);
  const nav = <AdminNav sections={sections}><p className="px-3 pb-2 text-body-sm opacity-80">{me.name || me.email} · {me.role === "super" ? "Super admin" : "Moderator"}</p><a href={`/${defaultLang().code}`} target="_blank" className={a}>View site</a><form action={logout}><button className={a + " w-full text-start"}>Sign out</button></form></AdminNav>;
  const brand = <span className="flex items-center gap-2 font-headline text-headline-sm uppercase tracking-widest"><Leaf />ASLI admin</span>;
  return <div className="lg:grid lg:grid-cols-[250px_1fr] min-h-screen"><aside className="bg-light-primary text-light-on-primary"><details className="lg:hidden p-4"><summary className="cursor-pointer">{brand}</summary>{nav}</details><div className="hidden lg:block sticky top-0 h-screen overflow-auto p-4"><div className="px-3 pb-4">{brand}</div>{nav}</div></aside><main className="p-5 lg:p-10 max-w-6xl w-full min-w-0">{children}</main></div>;
}
