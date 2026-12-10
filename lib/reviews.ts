import "server-only";
import { img, items } from "./content"; import { videoLink, type VideoLink } from "./video";
// A video is either a file uploaded in admin or a link to YouTube, Instagram, TikTok or Facebook.
export type ReviewVideo = { kind: "file"; src: string } | ({ kind: "link" } & VideoLink);
export type Review = { id: number; img: { src: string; alt: string } | null; audio: string | null; video: ReviewVideo | null; platform: string; format: string; name: string; city: string; rating: number; quote: string };
const file = (v: unknown) => (typeof v === "string" && v ? `/media/${v}` : null);
// The average stars and how many reviews have stars, or null when none has.
export function ratingOf(list: Review[]) { const r = list.filter((x) => x.rating); return r.length ? { avg: Math.round((r.reduce((a, x) => a + x.rating, 0) / r.length) * 10) / 10, n: r.length } : null; }
// Customer reviews, in the order set in admin. Names and words stay exactly as the customer wrote them.
export function reviewList(lang: string): Review[] {
  return items("review", lang).map((r) => { const up = file(r.data.video); const link = !up && typeof r.data.videoUrl === "string" ? videoLink(r.data.videoUrl) : null;
    return { id: r.id, img: img(r.data.image, lang), audio: file(r.data.audio), video: up ? { kind: "file" as const, src: up } : link ? { kind: "link" as const, ...link } : null, platform: String(r.data.platform || "other"), format: String(r.data.format || "message"), name: String(r.data.name ?? ""), city: String(r.data.city ?? ""), rating: Math.min(5, Math.max(0, Math.round(Number(r.data.rating) || 0))), quote: String(r.data.quote ?? "") }; })
    .filter((r) => r.img || r.audio || r.video || r.quote);
}
