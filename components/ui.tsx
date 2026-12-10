import Image from "next/image";
import type { Img } from "@/lib/content";
export function Leaf({ className = "w-5 h-5 text-light-secondary shrink-0" }: { className?: string }) {
  return <svg className={`leaf ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 21V9" /><path d="M12 14C9.5 14 7 12 7 9.5C9.5 9.5 12 11.5 12 14Z" /><path d="M12 11C14.5 11 17 9 17 6.5C14.5 6.5 12 8.5 12 11Z" /></svg>;
}
export function Pic({ img, className = "", sizes = "(min-width:1024px) 50vw, 100vw", priority, zoom }: { img: Img; className?: string; sizes?: string; priority?: boolean; zoom?: boolean }) {
  return <div className={`relative w-full overflow-hidden rounded-sm bg-light-surface-container ${className}`}>{img && <Image src={img.src} alt={img.alt} fill sizes={sizes} preload={priority} className={`object-cover ${zoom ? "transition-transform duration-surface-enter group-hover:scale-105" : ""}`} />}</div>;
}
// The dark green top of every page. With a picture it has two columns, without one it is centred.
export function Hero({ kicker, title, text, img, badge, small, children }: { kicker?: string; title: string; text?: string; img?: Img; badge?: string; small?: boolean; children?: React.ReactNode }) {
  return <section className={`hero text-light-on-primary ${img ? "" : "hero-mid"}`}><div className={`wrap ${small ? "py-gutter-xl lg:py-14" : "py-gutter-xl lg:py-16"} ${img ? "grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center" : ""}`}>
    <div className={img ? "lg:col-span-7 flex flex-col gap-gutter-md" : "max-w-3xl mx-auto flex flex-col items-center text-center gap-gutter-md"}>{kicker && <div className="flex items-center gap-gutter-sm"><Leaf className="w-4 h-4 text-light-secondary shrink-0" /><span className="kick-gold">{kicker}</span></div>}<h1 className="page-title text-balance">{title}</h1>{!img && <span className="w-16 h-px bg-light-secondary" aria-hidden />}{text && <p className="font-body text-body-lg opacity-90 max-w-prose text-pretty whitespace-pre-line">{text}</p>}{children}</div>
    {img && <div className="lg:col-span-5 relative w-full max-w-[340px] mx-auto"><div className="arch relative w-full aspect-[5/6] overflow-hidden"><Image src={img.src} alt={img.alt} fill preload sizes="(min-width:380px) 340px, 90vw" className="object-cover" /></div>{badge && <span className="absolute bottom-5 end-5 bg-light-secondary text-light-on-secondary rounded-full px-4 py-2 font-label text-label-lg shadow-lg">{badge}</span>}</div>}
  </div></section>;
}
// Unfinished text in [square brackets] is shown in the small typewriter style, like the design.
export function Txt({ children, className }: { children: string; className: string }) {
  if (!children) return null;
  return <p className={children.startsWith("[") ? "font-mono text-mono-sm text-light-tertiary" : className}>{children}</p>;
}
// Long text written in admin: "## " starts a heading, "- " a bullet, "1. " a numbered step, **words** are bold.
const bold = (s: string) => s.split(/\*\*(.+?)\*\*/g).map((x, i) => (i % 2 ? <strong key={i}>{x}</strong> : x));
export function Prose({ text }: { text: string }) {
  const out: React.ReactNode[] = []; let list: { ol: boolean; items: string[] } | null = null;
  const flush = () => { if (!list) return; const L = list.ol ? "ol" : "ul"; out.push(<L key={out.length} className={`${list.ol ? "list-decimal" : "list-disc"} ps-6 flex flex-col gap-1.5 font-body text-body-lg`}>{list.items.map((x, i) => <li key={i}>{bold(x)}</li>)}</L>); list = null; };
  for (const raw of text.split(/\n/)) { const x = raw.trim(); const m = x.match(/^(-|\d+\.)\s+(.*)$/);
    if (m) { const ol = m[1] !== "-"; if (list && list.ol !== ol) flush(); list ??= { ol, items: [] }; list.items.push(m[2]); continue; } flush();
    if (!x) continue; out.push(x.startsWith("## ") ? <h2 key={out.length} className="font-headline text-headline-md pt-gutter-md">{x.slice(3)}</h2> : <p key={out.length} className="font-body text-body-lg">{bold(x)}</p>); }
  flush(); return <div className="flex flex-col gap-gutter-md">{out}</div>;
}
export function Faqs({ list }: { list: { q: string; a: string }[] }) {
  return <div className="flex flex-col divide-y divide-light-outline-variant border-y border-light-outline-variant">
    {list.map((f, i) => <details key={i} className="group py-gutter-md" open={i === 0}>
      <summary className="flex items-center justify-between cursor-pointer list-none [&::-webkit-details-marker]:hidden font-title text-title-md text-light-on-surface gap-gutter-md"><span>{f.q}</span><svg className="w-5 h-5 shrink-0 text-light-tertiary transition-transform group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="m6 9 6 6 6-6" /></svg></summary>
      <div className="pt-gutter-sm"><Txt className="font-body text-body-md text-light-on-surface-variant text-pretty whitespace-pre-line">{f.a}</Txt></div>
    </details>)}
  </div>;
}
