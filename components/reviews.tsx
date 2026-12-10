"use client";
import { useEffect, useRef, useState } from "react"; import Image from "next/image"; import Link from "next/link";
import { ArrowRight, Camera, CircleDashed, ExternalLink, Newspaper, PenLine, Maximize2, MessageCircle, MessageSquare, Mic, Star, Video, X } from "lucide-react";
import { useSite } from "./cart"; import type { Review } from "@/lib/reviews";
const ICONS: Record<string, typeof Mic> = { message: MessageCircle, comment: MessageSquare, voice: Mic, video: Video, photo: Camera, story: CircleDashed, post: Newspaper, review: PenLine, other: MessageCircle };
const key = (pre: string, v: string) => pre + v[0].toUpperCase() + v.slice(1);
// "Instagram · Comment", or only the type when the platform is "Other"
const kindOf = (r: Review, ui: Record<string, string>) => [r.platform !== "other" ? ui[key("pf", r.platform)] : "", ui[key("ty", r.format)] ?? ui.tyOther].filter(Boolean).join(" · ");
function Stars({ n, label }: { n: number; label: string }) {
  return <span role="img" aria-label={label} className="flex gap-0.5 text-light-secondary">{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={15} aria-hidden fill={i <= n ? "currentColor" : "none"} strokeWidth={1.5} className={i <= n ? "" : "opacity-40"} />)}</span>;
}
const sized = (src: string, w = 1080) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;
// An uploaded review video: plays by itself, muted and on a loop, while it is on screen, and pauses when it
// scrolls away so a page with many videos stays light. Visitors can still unmute it with the controls.
function AutoVideo({ src, poster, label }: { src: string; poster: string | null; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return; el.muted = true;
    if (typeof IntersectionObserver === "undefined") { el.play().catch(() => {}); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) el.play().catch(() => {}); else el.pause(); }, { threshold: 0.25 });
    io.observe(el); return () => io.disconnect();
  }, [src]);
  return <video ref={ref} controls muted loop playsInline autoPlay preload="metadata" poster={poster ? sized(poster) : undefined} src={src} aria-label={label} className="block w-full max-h-[600px] rounded-md bg-black" />;
}
// A video review. Uploaded videos and YouTube, Instagram, TikTok and Facebook videos all start by themselves,
// muted and looping where the site allows it. Embeds load only when they come near the screen.
function VideoBox({ v, poster, label }: { v: NonNullable<Review["video"]>; poster: string | null; label: string }) {
  const { ui } = useSite();
  if (v.kind === "file") return <AutoVideo src={v.src} poster={poster} label={label} />;
  const pic = poster ? sized(poster) : v.thumb; const watch = ui.watchOn.replace("{site}", v.site);
  const box = `relative block w-full overflow-hidden rounded-md border border-light-outline-variant bg-light-primary ${v.tall ? "aspect-[9/16] max-h-[600px]" : "aspect-video"}`;
  const face = <>{pic ? <img src={pic} alt="" loading="lazy" onError={(e) => { e.currentTarget.hidden = true; }} className="absolute inset-0 w-full h-full object-cover" /> : <span aria-hidden className="absolute inset-0 bg-gradient-to-br from-light-primary to-light-tertiary" />}<span aria-hidden className="absolute inset-0 bg-black/25 group-hover:bg-black/10 transition-colors" /><span className="absolute inset-0 flex flex-col items-center justify-center gap-gutter-sm text-white"><span className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-light-secondary text-light-on-secondary shadow-xl transition-transform group-hover:scale-110"><ExternalLink size={24} aria-hidden /></span><span className="font-label text-label-sm uppercase tracking-wider drop-shadow">{watch}</span></span></>;
  if (!v.embed) return <a href={v.url} target="_blank" rel="noopener noreferrer" aria-label={`${watch}: ${label}`} className={`group ${box}`}>{face}</a>;
  return <div className="flex flex-col gap-gutter-xs">
    <div className={box}>{pic && <img src={pic} alt="" loading="lazy" onError={(e) => { e.currentTarget.hidden = true; }} className="absolute inset-0 w-full h-full object-cover" />}<iframe src={v.embed} title={label} loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 w-full h-full border-0" /></div>
    <a href={v.url} target="_blank" rel="noopener noreferrer" className="self-end inline-flex items-center gap-1 font-label text-label-sm text-light-tertiary underline underline-offset-2">{watch}<ExternalLink size={12} aria-hidden /></a>
  </div>;
}
// The "Real customers" section: screenshots, videos, voice notes and words from real customers, managed in admin.
export function Reviews({ list, t, limit, more }: { list: Review[]; t: Record<string, string>; limit?: number; more?: string }) {
  const { ui } = useSite(); const box = useRef<HTMLDialogElement>(null); const [big, setBig] = useState<Review["img"]>(null);
  if (!list.length) return null;
  const shown = limit ? list.slice(0, limit) : list; const rated = list.filter((r) => r.rating); const avg = rated.length ? rated.reduce((a, r) => a + r.rating, 0) / rated.length : 0;
  const open = (i: NonNullable<Review["img"]>) => { setBig(i); box.current?.showModal(); };
  return <section id="reviews" className="scroll-mt-24 bg-light-primary text-light-on-primary py-section relative overflow-hidden">
    <div className="wrap flex flex-col gap-gutter-xl">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg pb-gutter-lg border-b border-soft-botanical-green">
        <div className="flex flex-col gap-gutter-sm max-w-2xl"><span className="kick-gold">{t.kicker}</span><h2 className="d2 text-balance">{t.title}</h2>{t.text && <p className="font-body text-body-lg opacity-90 text-pretty">{t.text}</p>}</div>
        {avg > 0 && <div className="flex flex-col items-start md:items-end gap-1"><span className="font-headline text-[44px] leading-none text-light-secondary tabular-nums">{avg.toFixed(1)}</span><Stars n={Math.round(avg)} label={ui.stars.replace("{n}", avg.toFixed(1))} /></div>}
      </div>
      <div className="columns-1 sm:columns-2 lg:columns-3 gap-gutter-lg">
        {shown.map((r) => { const Icon = ICONS[r.format] ?? MessageCircle; const kind = kindOf(r, ui); const who = [r.name, r.city].filter(Boolean).join(" · "); const alt = who ? ui.reviewFrom.replace("{name}", who) : kind; const vlabel = who ? ui.videoFrom.replace("{name}", who) : ui.tyVideo;
          return <figure key={r.id} className="break-inside-avoid mb-gutter-lg rounded-lg bg-light-surface text-light-on-surface border border-light-secondary/50 shadow-xl p-gutter-md flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm"><span className="inline-flex items-center gap-gutter-xs rounded-full bg-light-surface-container px-3 py-1 font-label text-label-sm uppercase tracking-wider text-light-tertiary"><Icon size={14} aria-hidden />{kind}</span>{r.rating > 0 && <Stars n={r.rating} label={ui.stars.replace("{n}", String(r.rating))} />}</div>
            {r.video && <VideoBox v={r.video} poster={r.img?.src ?? null} label={vlabel} />}
            {r.img && !r.video && <button type="button" onClick={() => open({ src: r.img!.src, alt })} aria-label={`${ui.fullSize}: ${alt}`} className="group relative block w-full overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container max-h-[520px]"><Image src={r.img.src} alt={alt} width={720} height={1280} sizes="(min-width:1024px) 30vw, (min-width:640px) 45vw, 92vw" className="w-full h-auto object-cover object-top transition-transform duration-surface-enter group-hover:scale-[1.02]" /><span className="absolute top-2 end-2 inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-primary/80 text-light-on-primary opacity-80 group-hover:opacity-100"><Maximize2 size={15} aria-hidden /></span></button>}
            {r.audio && <div className="flex items-center gap-gutter-sm rounded-full bg-light-surface-container-low border border-light-outline-variant ps-3 pe-1 py-1"><Mic size={16} className="text-light-tertiary shrink-0" aria-hidden /><audio controls preload="none" src={r.audio} className="w-full h-9" aria-label={`${ui.tyVoice}${who ? `: ${who}` : ""}`} /></div>}
            {r.quote && <blockquote dir="auto" className="font-headline text-headline-sm italic text-pretty whitespace-pre-line before:content-['“'] before:text-light-secondary before:me-1 after:content-['”'] after:text-light-secondary after:ms-1">{r.quote}</blockquote>}
            {who && <figcaption dir="auto" className="flex items-center gap-gutter-sm font-label text-label-md uppercase tracking-widest text-light-tertiary border-t border-light-outline-variant pt-gutter-sm"><span className="w-6 h-px bg-light-secondary" aria-hidden />{who}</figcaption>}
          </figure>; })}
      </div>
      {more && list.length > shown.length && <Link href={more} className="btn-line self-center inline-flex items-center gap-gutter-sm">{ui.allReviews}<ArrowRight size={16} className="rtl:rotate-180" /></Link>}
    </div>
    <dialog data-lenis-prevent ref={box} onClick={(e) => e.target === e.currentTarget && box.current?.close()} onClose={() => setBig(null)} className="backdrop:bg-black/80 bg-transparent p-0 max-w-[95vw] max-h-[95vh] m-auto">
      {big && <div className="relative"><img src={`/_next/image?url=${encodeURIComponent(big.src)}&w=1920&q=75`} alt={big.alt} className="block max-w-[95vw] max-h-[92vh] w-auto h-auto rounded-md" /><button type="button" autoFocus onClick={() => box.current?.close()} aria-label={ui.close} className="absolute top-2 end-2 inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-primary text-light-on-primary border border-light-secondary"><X size={18} /></button></div>}
    </dialog>
  </section>;
}
