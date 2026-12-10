"use client";
import { useEffect, useRef } from "react";
// A short fireworks show over the page (about 5.5 seconds, then it fades out), in the site's gold and green.
// It never blocks clicks and is skipped for visitors who turn off animations in their device settings.
const RUN = 5500, FADE = 900;
type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; trail: boolean };
export function Fireworks({ play }: { play: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!play || !cv || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = cv.getContext("2d"); if (!ctx) return;
    const css = getComputedStyle(document.documentElement), v = (n: string, d: string) => { const s = css.getPropertyValue(n).trim(); return s ? `rgb(${s.split(/[\s,]+/).join(",")})` : d; };
    const colors = [v("--c-light-secondary", "rgb(201,162,74)"), "rgb(232,196,104)", "rgb(245,222,150)", v("--c-light-primary", "rgb(30,77,55)"), "rgb(94,160,92)", "rgb(140,196,110)"];
    const dpr = Math.min(devicePixelRatio || 1, 2); let w = 0, h = 0;
    const size = () => { w = innerWidth; h = innerHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }; size(); addEventListener("resize", size);
    const ps: P[] = [], rockets: P[] = []; const pick = () => colors[Math.floor(Math.random() * colors.length)];
    const burst = (x: number, y: number) => { const c = pick(), c2 = pick(), n = 90 + Math.floor(Math.random() * 50), sp = 3 + Math.random() * 3.5;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.random() * 0.1, s = sp * (0.55 + Math.random() * 0.5); ps.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: 55 + Math.random() * 35, c: Math.random() < 0.75 ? c : c2, trail: false }); } };
    const launch = () => rockets.push({ x: w * (0.15 + Math.random() * 0.7), y: h, vx: (Math.random() - 0.5) * 1.5, vy: -Math.sqrt(2 * 0.12 * h * (0.5 + Math.random() * 0.32)), life: 0, max: 0, c: colors[0], trail: true });
    const start = performance.now(); let next = 0, raf = 0;
    const tick = (now: number) => { const t = now - start; if (t > RUN + FADE) { ctx.clearRect(0, 0, w, h); return; }
      if (t < RUN - 900 && t >= next) { launch(); if (Math.random() < 0.45) launch(); next = t + 260 + Math.random() * 380; }
      ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = "source-over";
      cv.style.opacity = t > RUN ? String(1 - (t - RUN) / FADE) : "1";
      for (let i = rockets.length - 1; i >= 0; i--) { const r = rockets[i]; r.x += r.vx; r.y += r.vy; r.vy += 0.12; ctx.fillStyle = r.c; ctx.beginPath(); ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2); ctx.fill(); if (r.vy > -1.5 || r.y < h * 0.12) { burst(r.x, r.y); rockets.splice(i, 1); } }
      for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; p.life++; p.x += p.vx; p.y += p.vy; p.vx *= 0.975; p.vy = p.vy * 0.975 + 0.045; const a = 1 - p.life / p.max; if (a <= 0) { ps.splice(i, 1); continue; }
        ctx.globalAlpha = a; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 3.2 * a + 0.8, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1; raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", size); ctx.clearRect(0, 0, w, h); };
  }, [play]);
  return play ? <canvas ref={ref} aria-hidden className="fixed inset-0 w-full h-full pointer-events-none z-[70]" /> : null;
}
