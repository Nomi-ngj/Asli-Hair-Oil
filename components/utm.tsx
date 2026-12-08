"use client";
// Makes a tagged link for an ad or post, so the Analytics page can show which ad brought each visitor and order.
import { useState } from "react";
const SOURCES = [["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["google", "Google"], ["youtube", "YouTube"], ["whatsapp", "WhatsApp"], ["influencer", "Influencer"]];
export function UtmBuilder({ root, pages }: { root: string; pages: [string, string][] }) {
  const [page, setPage] = useState(pages[0]?.[0] ?? "/"); const [src, setSrc] = useState("facebook"); const [paid, setPaid] = useState(true); const [camp, setCamp] = useState(""); const [ad, setAd] = useState(""); const [copied, setCopied] = useState(false);
  const slug = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const q = new URLSearchParams({ utm_source: src, utm_medium: paid ? "paid" : "social", ...(camp ? { utm_campaign: slug(camp) } : {}), ...(ad ? { utm_content: slug(ad) } : {}) });
  const url = `${root}${page}?${q}`;
  return <div className="flex flex-col gap-3">
    <div className="grid sm:grid-cols-2 gap-3">
      <label className="flex flex-col gap-1"><span className="lbl">Page the ad opens</span><select value={page} onChange={(e) => setPage(e.target.value)} className="field py-2">{pages.map(([p, l]) => <option key={p} value={p}>{l}</option>)}</select></label>
      <label className="flex flex-col gap-1"><span className="lbl">Where the ad or post runs</span><select value={src} onChange={(e) => setSrc(e.target.value)} className="field py-2">{SOURCES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <label className="flex flex-col gap-1"><span className="lbl">Campaign name</span><input value={camp} onChange={(e) => setCamp(e.target.value)} placeholder="e.g. Eid sale" className="field py-2" /></label>
      <label className="flex flex-col gap-1"><span className="lbl">Which ad (optional)</span><input value={ad} onChange={(e) => setAd(e.target.value)} placeholder="e.g. video 1" className="field py-2" /></label>
    </div>
    <label className="flex items-center gap-2"><input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} className="w-5 h-5 accent-light-primary" />This is a paid ad (untick for a normal post, bio link or story)</label>
    <div className="flex flex-wrap items-center gap-2"><code className="flex-1 min-w-0 break-all rounded-sm bg-light-surface-container px-3 py-2 text-mono-sm">{url}</code><button type="button" className="btn2 py-2" onClick={() => navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}>{copied ? "Copied" : "Copy link"}</button></div>
  </div>;
}
