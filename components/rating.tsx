import Link from "next/link"; import { Star } from "lucide-react";
// "★★★★★ 4.8 out of 5 · 12 reviews", linking to the reviews section. Shown only once there is a published review with stars.
export function Rating({ r, ui, href, className = "" }: { r: { avg: number; n: number } | null; ui: Record<string, string>; href: string; className?: string }) {
  if (!r) return null;
  const label = (r.n === 1 ? ui.ratingOne : ui.ratingMany).replace("{avg}", r.avg.toFixed(1)).replace("{n}", String(r.n));
  return <Link href={href} className={`self-start inline-flex flex-wrap items-center gap-2 font-label text-label-md hover:underline underline-offset-4 ${className}`}><span aria-hidden className="flex gap-0.5 text-light-secondary">{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={16} fill={i <= Math.round(r.avg) ? "currentColor" : "none"} strokeWidth={1.5} />)}</span><span>{label}</span></Link>;
}
