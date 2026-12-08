"use client";
import Link from "next/link"; import { usePathname } from "next/navigation"; import { useState } from "react";
import type { NavSection } from "@/lib/admin-nav";

const a = "flex items-center justify-between gap-2 px-3 py-1.5 rounded-sm hover:bg-light-on-primary/10";
const on = (path: string, href: string) => path === href || path.startsWith(href + "/");

// Sidebar menu: one collapsible section per site page. The section holding the open page starts open;
// typing in the box shows every matching item, whatever section it is in.
export function AdminNav({ sections, children }: { sections: NavSection[]; children?: React.ReactNode }) {
  const path = usePathname() ?? ""; const [q, setQ] = useState(""); const s = q.trim().toLowerCase();
  const link = (i: NavSection["items"][number]) => <Link key={i.href} href={i.href} aria-current={on(path, i.href) ? "page" : undefined} className={`${a} ${on(path, i.href) ? "bg-light-on-primary/15 font-semibold" : ""}`}><span>{i.label}</span></Link>;
  return <nav className="flex flex-col gap-1">
    <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find in menu" aria-label="Find in menu" className="mx-1 mb-2 px-3 py-1.5 rounded-sm bg-light-on-primary/10 placeholder:text-light-on-primary/60 outline-none focus:ring-2 focus:ring-light-on-primary/40" />
    {s ? (() => { const hits = sections.flatMap((x) => x.items.filter((i) => (x.title + " " + i.label).toLowerCase().includes(s)).map((i) => ({ ...i, label: `${x.title} · ${i.label}` }))); return hits.length ? hits.map(link) : <p className="px-3 py-1.5 opacity-70">Nothing found.</p>; })() : <>
      <Link href="/admin" aria-current={path === "/admin" ? "page" : undefined} className={`${a} ${path === "/admin" ? "bg-light-on-primary/15 font-semibold" : ""}`}>Overview</Link>
      {sections.map((x) => <details key={x.title} open={x.items.some((i) => on(path, i.href)) || undefined} className="group">
        <summary className="kick-gold px-3 pt-3 pb-1 cursor-pointer list-none flex items-center justify-between select-none"><span>{x.title}</span><span className="text-[10px] opacity-70">{x.items.length} <span aria-hidden className="inline-block transition-transform group-open:rotate-90">›</span></span></summary>
        <div className="flex flex-col ps-2">{x.items.map(link)}</div></details>)}
    </>}
    <div className="mt-3 pt-3 border-t border-light-on-primary/20">{children}</div>
  </nav>;
}
