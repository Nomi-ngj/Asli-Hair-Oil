import "server-only";
// Built-in visit statistics. No names, phone numbers or IP addresses are stored: each browser gets a random id.
// Where a visitor came from is worked out from ad links (utm_ tags and ad click ids) or the site they came from.
import { db } from "./db"; import { settings } from "./content";

export type Src = { source: string; medium: string; campaign: string; content: string; term: string; click: string; ref: string };
export const EMPTY: Src = { source: "", medium: "", campaign: "", content: "", term: "", click: "", ref: "" };
const cut = (v: unknown, n = 120) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const SEARCH = /(^|\.)(google|bing|yahoo|duckduckgo|yandex|baidu|ecosia)\./;
const SOCIAL: [RegExp, string][] = [[/facebook\.|fb\.me|fb\.com/, "facebook"], [/instagram\./, "instagram"], [/tiktok\./, "tiktok"], [/youtube\.|youtu\.be/, "youtube"], [/whatsapp\.|wa\.me/, "whatsapp"], [/(^|\.)t\.co$|twitter\.|x\.com/, "x"], [/linkedin\./, "linkedin"], [/pinterest\./, "pinterest"], [/snapchat\./, "snapchat"]];
export const PAID = /^(cpc|ppc|paid|paidsocial|paid_social|paid-social|ads?|cpm|display|sponsored)$/i;
const CLICK: Record<string, [string, string]> = { gclid: ["google", "cpc"], gbraid: ["google", "cpc"], wbraid: ["google", "cpc"], ttclid: ["tiktok", "cpc"], fbclid: ["facebook", ""], msclkid: ["bing", "cpc"] };
// Raw values from the browser become one clean source.
export function clean(raw: Record<string, unknown> | null | undefined): Src {
  const r = raw ?? {}; const s: Src = { source: cut(r.source, 60).toLowerCase(), medium: cut(r.medium, 60).toLowerCase(), campaign: cut(r.campaign), content: cut(r.content), term: cut(r.term), click: cut(r.click, 10).toLowerCase(), ref: cut(r.ref, 100).toLowerCase() };
  if (!(s.click in CLICK)) s.click = "";
  if (!s.source && s.click) [s.source, s.medium] = [CLICK[s.click][0], s.medium || CLICK[s.click][1] || (s.ref.includes("instagram") ? "social" : "social")];
  if (s.click === "fbclid" && !s.source.match(/facebook|instagram|meta/)) s.source ||= "facebook";
  if (!s.source && s.ref) { const so = SOCIAL.find(([re]) => re.test(s.ref)); if (so) [s.source, s.medium] = [so[1], "social"]; else if (SEARCH.test(s.ref)) [s.source, s.medium] = [s.ref.match(SEARCH)![2], "organic"]; else [s.source, s.medium] = [s.ref.replace(/^www\./, ""), "referral"]; }
  if (!s.source) [s.source, s.medium] = ["direct", "none"];
  return s;
}
export const isAd = (s: Pick<Src, "medium" | "click">) => PAID.test(s.medium) || ["gclid", "gbraid", "wbraid", "ttclid", "msclkid"].includes(s.click);
export const TYPES = ["view", "add", "checkout", "order"] as const;
export function record(e: { vid: string; type: string; path: string; lang: string; device: string; product?: number | null; value?: number | null; oref?: string; src: Src }) {
  db().prepare("insert into events(vid,type,path,lang,source,medium,campaign,content,term,click,ref,device,product,value,oref) values(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
    .run(e.vid, e.type, e.path, e.lang, e.src.source, e.src.medium, e.src.campaign, e.src.content, e.src.term, e.src.click, e.src.ref, e.device, e.product ?? null, e.value ?? null, e.oref ?? "");
  if (Math.random() < 0.01) db().prepare("delete from events where at < datetime('now','-400 days')").run(); // keep about a year
}
// Ad and statistics tags you can switch on in admin. Empty = off.
export type Tags = { ga4: string; meta: string; tiktok: string; clarity: string };
export const tags = (): Tags => { try { return { ga4: "", meta: "", tiktok: "", clarity: "", ...JSON.parse(settings().analytics ?? "{}") }; } catch { return { ga4: "", meta: "", tiktok: "", clarity: "" }; } };
export const NAMES: Record<string, string> = { google: "Google", facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", whatsapp: "WhatsApp", bing: "Bing", x: "X (Twitter)", direct: "Direct (typed the address, or an app)" };
// "Facebook ad", "Google search", "Instagram post", "Direct"
export function label(source: string, medium: string, click = "") {
  const n = NAMES[source] ?? source; if (source === "direct") return n;
  if (PAID.test(medium) || ["gclid", "gbraid", "wbraid", "ttclid", "msclkid"].includes(click)) return `${n} ad`;
  return medium === "organic" ? `${n} search` : medium === "social" ? `${n} (post or profile)` : medium === "referral" ? `${n} (link on another site)` : medium && medium !== "none" ? `${n} · ${medium}` : n;
}
