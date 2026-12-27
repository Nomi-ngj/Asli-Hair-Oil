"use client";
// The visitor activity log: pages opened, buttons and links tapped, cart and checkout steps and errors, sent to admin,
// Visitor activity, under a random visitor code. What people type is never read: for a form field only its name is sent.
import { usePathname } from "next/navigation"; import { useEffect, useRef, useState } from "react";
import { device, vid } from "./analytics"; import { codeOf } from "@/lib/visitor";
type Data = { label?: string; id?: number; pack?: number; qty?: number };
let queue: (Data & { type: string; path: string; at: number })[] = []; let timer: ReturnType<typeof setTimeout> | undefined;
function flush() {
  clearTimeout(timer); timer = undefined;
  while (queue.length) {
    const list = queue.slice(0, 40); queue = queue.slice(40); const now = Date.now();
    const body = JSON.stringify({ vid: vid(), device: device(), lang: location.pathname.split("/")[1] ?? "", steps: list.map(({ at, ...s }) => ({ ...s, ago: now - at })) });
    if (!navigator.sendBeacon?.("/t/steps", new Blob([body], { type: "application/json" }))) fetch("/t/steps", { method: "POST", body, keepalive: true }).catch(() => {});
  }
}
// Steps are sent together every 2 seconds, and at once when the page is left or hidden.
export function step(type: string, d: Data = {}) {
  try { queue.push({ ...d, ...(d.label ? { label: d.label.replace(/\s+/g, " ").trim().slice(0, 200) } : {}), type, path: location.pathname, at: Date.now() }); if (queue.length >= 40) flush(); else timer ??= setTimeout(flush, 2000); } catch {}
}
const nameOf = (e: Element) => (e.getAttribute("aria-label") || (e as HTMLElement).innerText || e.getAttribute("title") || "").replace(/\s+/g, " ").trim().slice(0, 80);
export function Steps() {
  const path = usePathname(); const last = useRef("");
  useEffect(() => { if (last.current === path) return; last.current = path; step("view"); }, [path]);
  useEffect(() => {
    const tap = (e: MouseEvent) => { const el = e.target instanceof Element ? e.target.closest("button, a, summary, [role=button]") : null; if (el) step("tap", { label: nameOf(el) || el.id || el.tagName.toLowerCase() }); };
    const field = (e: Event) => { const el = e.target; if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) step("field", { label: el.name || el.id }); };
    const seen = new Set<string>(); // the same error is sent once per page load
    const bad = (m: unknown) => { const label = String(m || "Unknown error"); if (seen.has(label) || seen.size >= 10) return; seen.add(label); step("error", { label }); };
    const error = (e: ErrorEvent) => bad(e.message); const reject = (e: PromiseRejectionEvent) => { if (e.reason?.name !== "AbortError") bad(e.reason?.message ?? e.reason); };
    const back = () => step("back"); const shown = (e: PageTransitionEvent) => { if (e.persisted) step("return"); };
    const hide = () => { if (document.visibilityState === "hidden") flush(); };
    document.addEventListener("click", tap, true); document.addEventListener("change", field, true); addEventListener("error", error); addEventListener("unhandledrejection", reject);
    addEventListener("popstate", back); addEventListener("pageshow", shown); addEventListener("pagehide", flush); document.addEventListener("visibilitychange", hide);
    return () => { document.removeEventListener("click", tap, true); document.removeEventListener("change", field, true); removeEventListener("error", error); removeEventListener("unhandledrejection", reject);
      removeEventListener("popstate", back); removeEventListener("pageshow", shown); removeEventListener("pagehide", flush); document.removeEventListener("visibilitychange", hide); };
  }, []);
  return null;
}
// "Visitor code: V-7K4QM", at the bottom of the cart and on the thank-you screen.
export function VisitorCode({ text, help }: { text: string; help: string }) {
  const [code, setCode] = useState(""); useEffect(() => setCode(codeOf(vid())), []); const [a, b] = text.split("{code}");
  return <p data-visitor className="wrap pb-gutter-xl min-h-12 text-center font-body text-body-sm text-light-on-surface-variant">{code && <>{a}<b dir="ltr" className="font-mono text-mono-sm select-all">{code}</b>{b} · {help}</>}</p>;
}
