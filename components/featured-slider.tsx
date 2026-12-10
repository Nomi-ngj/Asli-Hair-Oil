"use client";
// The featured products on the home page when more than one is featured: one full card with about a third of the
// next one showing. Swipe on phones, arrows or drag with the mouse on computers. Works the same in right-to-left languages.
import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react"; import { ChevronLeft, ChevronRight } from "lucide-react";
export function FeaturedSlider({ children, label, prev, next }: { children: ReactNode; label: string; prev: string; next: string }) {
  const track = useRef<HTMLUListElement>(null); const [edge, setEdge] = useState({ start: true, end: false });
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const check = useCallback(() => { const el = track.current; if (!el) return; const pos = Math.abs(el.scrollLeft); setEdge({ start: pos <= 2, end: pos + el.clientWidth >= el.scrollWidth - 2 }); }, []);
  useEffect(() => { check(); const el = track.current; if (!el) return; el.addEventListener("scroll", check, { passive: true }); window.addEventListener("resize", check); return () => { el.removeEventListener("scroll", check); window.removeEventListener("resize", check); }; }, [check]);
  const rtl = () => !!track.current && getComputedStyle(track.current).direction === "rtl";
  const step = () => { const el = track.current, first = el?.firstElementChild as HTMLElement | null; return first ? first.offsetWidth + parseFloat(getComputedStyle(el!).columnGap || "0") : 0; };
  const go = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * step() * (rtl() ? -1 : 1), behavior: "smooth" });
  // Mouse drag: phones and touchpads already scroll natively, so only a mouse is handled here.
  const down = (e: React.PointerEvent) => { const el = track.current; if (!el || e.pointerType !== "mouse" || e.button !== 0 || (e.target as HTMLElement).closest("button,input,select,textarea,label")) return; drag.current = { x: e.clientX, left: el.scrollLeft, moved: false }; };
  const move = (e: React.PointerEvent) => { const d = drag.current, el = track.current; if (!d || !el) return; const dx = e.clientX - d.x; if (!d.moved && Math.abs(dx) < 6) return; if (!d.moved) { d.moved = true; el.style.scrollSnapType = "none"; el.style.scrollBehavior = "auto"; el.setPointerCapture(e.pointerId); } el.scrollLeft = d.left - dx; };
  const up = (e: React.PointerEvent) => { const d = drag.current, el = track.current; drag.current = null; if (!d?.moved || !el) return; if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    const s = step(), pos = Math.abs(el.scrollLeft), to = Math.round(pos / s) * s; el.style.scrollBehavior = ""; el.scrollTo({ left: rtl() ? -to : to, behavior: "smooth" }); setTimeout(() => { el.style.scrollSnapType = ""; }, 400);
    const stop = (c: Event) => { c.preventDefault(); c.stopPropagation(); }; el.addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => el.removeEventListener("click", stop, { capture: true }), 0); };
  const btn = "w-11 h-11 rounded-full border border-light-secondary flex items-center justify-center transition-opacity hover:bg-light-secondary hover:text-light-on-secondary disabled:opacity-30 disabled:pointer-events-none";
  return <div role="region" aria-roledescription="carousel" aria-label={label} className="flex flex-col gap-gutter-lg">
    <ul ref={track} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDragStart={(e) => e.preventDefault()} className="flex gap-gutter-md overflow-x-auto snap-x snap-mandatory scroll-smooth overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:cursor-grab active:md:cursor-grabbing">
      {Children.toArray(children).map((c, i, all) => <li key={i} aria-roledescription="slide" aria-label={`${i + 1} / ${all.length}`} className="shrink-0 basis-[88%] md:basis-[75%] snap-start">{c}</li>)}
    </ul>
    <div className="hidden md:flex justify-end gap-gutter-sm"><button type="button" aria-label={prev} disabled={edge.start} onClick={() => go(-1)} className={btn}><ChevronLeft size={20} className="rtl:rotate-180" /></button><button type="button" aria-label={next} disabled={edge.end} onClick={() => go(1)} className={btn}><ChevronRight size={20} className="rtl:rotate-180" /></button></div>
  </div>;
}
