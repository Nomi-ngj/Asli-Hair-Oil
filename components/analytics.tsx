"use client";
// Counts visits for the admin Analytics page, and passes the same moments to the ad and statistics tags
// (Google Analytics 4, Meta Pixel, TikTok Pixel) when their ids are filled in under admin, Analytics.
// Each browser gets a random id. Where a visitor came from (an ad link, a search, a social post) is kept for 30 days,
// so an order placed a few days after clicking an ad still counts for that ad.
import Script from "next/script"; import { usePathname } from "next/navigation"; import { useEffect } from "react";

type Ev = "view" | "add" | "checkout" | "order";
type Data = { product?: number; value?: number; oref?: string; qty?: number };
const SRC = "asli-src", VID = "asli-vid", DAY = 864e5;
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} } };
const vid = () => { let v = store.get(VID); if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); store.set(VID, v); } return v; };
// The newest ad click, tagged link or outside site wins. A direct visit keeps the earlier source.
function landing() {
  const u = new URL(location.href), q = u.searchParams, click = ["gclid", "gbraid", "wbraid", "fbclid", "ttclid", "msclkid"].find((k) => q.get(k));
  let ref = ""; try { const r = document.referrer && new URL(document.referrer); if (r && r.host !== location.host) ref = r.host; } catch {}
  const utm = ["source", "medium", "campaign", "content", "term"].map((k) => [k, q.get(`utm_${k}`) ?? ""]);
  if (click || ref || utm.some(([, v]) => v)) store.set(SRC, JSON.stringify({ ...Object.fromEntries(utm), click: click ?? "", ref, at: Date.now() }));
}
export function source(): Record<string, string> { try { const s = JSON.parse(store.get(SRC) ?? "null"); return s && Date.now() - s.at < 30 * DAY ? s : {}; } catch { return {}; } }
const device = () => (innerWidth < 768 ? "mobile" : innerWidth < 1100 ? "tablet" : "desktop");
type W = { gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void; ttq?: { page: () => void; track: (e: string, d?: object) => void }; __asliOff?: boolean; __asliCur?: string };
export function track(type: Ev, d: Data = {}) {
  const w = window as unknown as W; if (w.__asliOff) return; const lang = location.pathname.split("/")[1] ?? "", cur = w.__asliCur ?? "PKR";
  const body = JSON.stringify({ type, vid: vid(), path: location.pathname, lang, device: device(), src: source(), ...d });
  if (!navigator.sendBeacon?.("/t", new Blob([body], { type: "application/json" }))) fetch("/t", { method: "POST", body, keepalive: true }).catch(() => {});
  const money = d.value != null ? { value: d.value, currency: cur } : {};
  if (type === "view") { w.gtag?.("event", "page_view", { page_location: location.href }); w.fbq?.("track", "PageView"); w.ttq?.page(); }
  if (type === "add") { w.gtag?.("event", "add_to_cart", money); w.fbq?.("track", "AddToCart", money); w.ttq?.track("AddToCart", money); }
  if (type === "checkout") { w.gtag?.("event", "begin_checkout", money); w.fbq?.("track", "InitiateCheckout", money); w.ttq?.track("InitiateCheckout", money); }
  if (type === "order") { w.gtag?.("event", "purchase", { transaction_id: d.oref, ...money }); w.fbq?.("track", "Purchase", money); w.ttq?.track("PlaceAnOrder", money); }
}
export function Analytics({ off, ga4, meta, tiktok, currency }: { off: boolean; ga4: string; meta: string; tiktok: string; currency: string }) {
  const path = usePathname();
  useEffect(() => { const w = window as unknown as W; w.__asliOff = off; w.__asliCur = currency; if (!off) landing(); }, [off, currency]);
  // the tags load after the page, so the first page view waits a moment for them
  useEffect(() => { if (off) return; const id = setTimeout(() => track("view"), 300); return () => clearTimeout(id); }, [path, off]);
  if (off) return null;
  return <>
    {ga4 && <><Script src={`https://www.googletagmanager.com/gtag/js?id=${ga4}`} strategy="afterInteractive" /><Script id="ga4" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga4}',{send_page_view:false});`}</Script></>}
    {meta && <Script id="meta-pixel" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${meta}');`}</Script>}
    {tiktok && <Script id="tiktok-pixel" strategy="afterInteractive">{`!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=i,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=d.createElement("script");o.type="text/javascript",o.async=!0,o.src=i+"?sdkid="+e+"&lib="+t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${tiktok}');}(window,document,'ttq');`}</Script>}
  </>;
}
