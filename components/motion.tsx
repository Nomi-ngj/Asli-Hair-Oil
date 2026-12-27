"use client";
// Scroll animations for the whole site: smooth scrolling (Lenis) and scroll-driven effects (GSAP ScrollTrigger).
// Nothing here changes the page's content: with animations off, or "reduce motion" on in the visitor's
// system settings, the site looks the same, just without movement. Effects only move things up and down
// or change size and opacity, so they work the same in left-to-right and right-to-left languages.
import { useEffect, useLayoutEffect, useRef } from "react"; import { usePathname } from "next/navigation";
import gsap from "gsap"; import { ScrollTrigger } from "gsap/ScrollTrigger"; import Lenis from "lenis";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let live: Lenis | null = null;
const jump = (y: number) => { live?.scrollTo(y, { immediate: true, force: true }); scrollTo({ top: y, behavior: "instant" }); };
// One visit to one page in the browser's history (older browsers: just the page's address)
const visit = () => (window as { navigation?: { currentEntry?: { key: string } | null } }).navigation?.currentEntry?.key ?? location.pathname;
// Scrolls an element into view, smoothly when smooth scrolling is on, and at once with "reduce motion"
export function glide(el: Element, block: "start" | "center" = "start") {
  const r = el.getBoundingClientRect(); const gap = block === "center" ? Math.max((innerHeight - r.height) / 2, 90) : 100;
  if (live) { live.resize(); live.scrollTo(Math.max(0, r.top + scrollY - gap)); return; }
  el.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block });
}
// Things that rise into view as they are reached. Parts of the first screen are left alone, so nothing flickers on load.
const REVEAL = "main h2, main h3, main .kick, main .kick-gold, main .lead, main .card, main figure, main blockquote, main details, main [data-reveal]";
const SKIP = ".hero, [data-scene-step], [data-float], [data-no-reveal]";

function countUp(el: HTMLElement) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const nodes: { node: Text; text: string; n: number }[] = [];
  for (let t = walker.nextNode() as Text | null; t; t = walker.nextNode() as Text | null) { const m = t.data.match(/\d+/); if (m && Number(m[0]) > 1 && Number(m[0]) < 10000) nodes.push({ node: t, text: t.data, n: Number(m[0]) }); }
  if (!nodes.length) return;
  const o = { p: 0.6 }; const show = () => nodes.forEach((x) => { x.node.data = x.text.replace(/\d+/, String(Math.round(x.n * o.p))); });
  gsap.to(o, { p: 1, duration: 0.7, ease: "power2.out", onUpdate: show, onComplete: () => nodes.forEach((x) => { x.node.data = x.text; }), scrollTrigger: { trigger: el, start: "top 90%", once: true, onEnter: show } });
  // the real text comes back if the effect is removed, for example when the page changes
  return () => nodes.forEach((x) => { x.node.data = x.text; });
}

function build() {
  const vh = innerHeight; const mm = gsap.matchMedia(); const undo: (() => void)[] = [];
  // 1. Gentle rise and fade, in small groups so things arrive one after another.
  const all = gsap.utils.toArray<HTMLElement>(REVEAL).filter((el) => !el.closest(SKIP) && el.getBoundingClientRect().top > vh * 0.92);
  const list = all.filter((el) => !all.some((o) => o !== el && o.contains(el)));
  if (list.length) { gsap.set(list, { autoAlpha: 0, y: 24 }); ScrollTrigger.batch(list, { start: "top 95%", once: true, onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, duration: 0.5, ease: "power2.out", stagger: 0.05, overwrite: true }) }); }
  // 2. Ingredient cards float in, slightly tilted, and settle.
  gsap.utils.toArray<HTMLElement>("[data-float]").forEach((grid) => { const kids = [...grid.children] as HTMLElement[]; if (grid.getBoundingClientRect().top < vh * 0.92) return;
    gsap.set(kids, { autoAlpha: 0, y: 40, scale: 0.97, rotate: (i) => (i % 2 ? 1.5 : -1.5) });
    ScrollTrigger.batch(kids, { start: "top 95%", once: true, onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, scale: 1, rotate: 0, duration: 0.6, ease: "power2.out", stagger: 0.06, overwrite: true }) }); });
  // 3. Numbers count up: "11 traditional herbs", "6 pure oils".
  gsap.utils.toArray<HTMLElement>("[data-count]").forEach((el) => { const u = countUp(el); if (u) undo.push(u); });
  // 4. The top of each page: the picture slowly grows and the words drift up and fade as you scroll away.
  const hero = document.querySelector<HTMLElement>("main .hero");
  if (hero) { const st = { trigger: hero, start: "top top", end: "bottom top", scrub: true };
    const pic = hero.querySelector<HTMLElement>(".arch img, [data-zoom] img"); if (pic) gsap.fromTo(pic, { scale: 1 }, { scale: 1.14, yPercent: 6, ease: "none", scrollTrigger: st });
    const words = hero.querySelector<HTMLElement>("h1")?.parentElement; if (words) gsap.to(words, { y: -70, autoAlpha: 0.15, ease: "none", scrollTrigger: st }); }
  // 5. Pictures open like a window as they come in (the main product picture and the story picture).
  gsap.utils.toArray<HTMLElement>("[data-clip]").forEach((el) => gsap.fromTo(el, { clipPath: "inset(5% 5% 5% 5% round 20px)" }, { clipPath: "inset(0% 0% 0% 0% round 8px)", ease: "none", scrollTrigger: { trigger: el, start: "top 98%", end: "top 65%", scrub: 0.3 } }));
  // 6. The pinned bottle: the picture stays in place (CSS sticky) while the reasons scroll past it.
  gsap.utils.toArray<HTMLElement>("[data-scene]").forEach((scene) => {
    scene.querySelectorAll<HTMLElement>("[data-scene-step]").forEach((s) => gsap.fromTo(s, { opacity: 0.45, y: 16 }, { opacity: 1, y: 0, ease: "none", scrollTrigger: { trigger: s, start: "top 92%", end: "top 70%", scrub: 0.3 } }));
    const bar = scene.querySelector<HTMLElement>("[data-scene-bar]"); if (bar) gsap.fromTo(bar, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: scene, start: "top 60%", end: "bottom 70%", scrub: true } });
    mm.add("(min-width: 1024px)", () => { const img = scene.querySelector<HTMLElement>("[data-scene-pic] img"); if (img) gsap.fromTo(img, { scale: 1.25, yPercent: -6 }, { scale: 1, yPercent: 6, ease: "none", scrollTrigger: { trigger: scene, start: "top bottom", end: "bottom top", scrub: true } }); });
  });
  // 7. Depth: pictures move a little slower than the page. Only on bigger screens, to keep phones fast.
  mm.add("(min-width: 768px)", () => gsap.utils.toArray<HTMLImageElement>('main img[data-nimg="fill"]').filter((i) => !i.closest(".hero, [data-scene], [data-no-parallax]") && i.parentElement).forEach((i) =>
    gsap.fromTo(i, { scale: 1.16, yPercent: -7 }, { yPercent: 7, ease: "none", scrollTrigger: { trigger: i.parentElement!, start: "top bottom", end: "bottom top", scrub: true } })));
  // 8. Dark bands and the closing message grow into place as they arrive.
  gsap.utils.toArray<HTMLElement>("[data-grow]").forEach((el) => gsap.fromTo(el, { scale: 0.97, autoAlpha: 0.7 }, { scale: 1, autoAlpha: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 98%", end: "top 70%", scrub: 0.3 } }));
  return () => { undo.forEach((u) => u()); mm.revert(); };
}

// A new page starts at the top. The back and forward buttons return to the place the customer left.
// The browser can't be trusted with that last part: it looks for the old place while the page being left is still showing.
// When that page is short (a cart that was just emptied), the product page came back near its end instead of at the buy box.
function usePlace(path: string) {
  const places = useRef(new Map<string, number>()); const now = useRef(""); const shown = useRef(path); const back = useRef(false); const first = useRef(true);
  useEffect(() => {
    const note = () => { if (!back.current) places.current.set(now.current, scrollY); };
    // the address has changed but the old page is still showing, so its place is not noted from here on
    const pop = () => { if (location.pathname !== shown.current) back.current = true; else { back.current = false; now.current = visit(); } };
    addEventListener("scroll", note, { passive: true }); addEventListener("popstate", pop);
    return () => { removeEventListener("scroll", note); removeEventListener("popstate", pop); };
  }, []);
  useLayoutEffect(() => {
    shown.current = path; now.current = visit(); const y = places.current.get(now.current); const went = back.current;
    if (first.current) { first.current = false; back.current = false; return; }
    if (!went) { if (!location.hash) jump(0); return; }
    if (y === undefined) { back.current = false; return; }
    // Put back now, and held for a moment while the browser makes its own attempt and pictures load. Any touch lets go.
    jump(y); const until = performance.now() + 400; let id = 0;
    const stop = () => { cancelAnimationFrame(id); back.current = false; for (const e of HANDS) removeEventListener(e, stop); };
    const hold = () => { if (Math.abs(scrollY - y) > 1) jump(y); if (performance.now() < until) id = requestAnimationFrame(hold); else stop(); };
    id = requestAnimationFrame(hold); for (const e of HANDS) addEventListener(e, stop, { passive: true });
    return stop;
  }, [path]);
}
const HANDS = ["touchstart", "wheel", "keydown", "pointerdown"];

export function Motion({ on }: { on: boolean }) {
  const path = usePathname(); usePlace(path);
  useEffect(() => {
    if (!on || calm()) return;
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: 0.09, anchors: { offset: -100 } }); lenis.on("scroll", ScrollTrigger.update); live = lenis;
    const tick = (t: number) => lenis.raf(t * 1000); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(tick); lenis.destroy(); live = null; };
  }, [on]);
  useEffect(() => {
    if (!on || calm()) return;
    gsap.registerPlugin(ScrollTrigger); let undo: (() => void) | undefined;
    const ctx = gsap.context(() => { undo = build(); });
    // pictures and fonts change the page height after loading, so the start and end points are measured again
    const again = () => ScrollTrigger.refresh(); const id = setTimeout(again, 400); addEventListener("load", again);
    return () => { clearTimeout(id); removeEventListener("load", again); ctx.revert(); undo?.(); }; // undo last: removing the effects first could leave a number at 0
  }, [on, path]);
  return null;
}
