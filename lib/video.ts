// Video links from YouTube, Instagram, TikTok and Facebook, turned into players the site can show.
// Used by the admin (to check a link when it is saved) and by the website (to play it).
// Embeds start muted and loop where the site allows it (YouTube, TikTok); Instagram has no autoplay option.
export type VideoLink = { site: "YouTube" | "Instagram" | "TikTok" | "Facebook"; url: string; embed: string | null; thumb: string | null; tall: boolean };
export const VIDEO_SITES = "YouTube, Instagram, TikTok or Facebook";
export function videoLink(raw: string): VideoLink | null {
  let u: URL; try { u = new URL(raw.trim()); } catch { return null; } if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.toLowerCase().replace(/^(www|m|mobile)\./, ""); const parts = u.pathname.split("/").filter(Boolean); const url = u.toString();
  const ok = (s: string | undefined | null, re: RegExp) => (s && re.test(s) ? s : null);
  if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "youtu.be" || host === "music.youtube.com") {
    const id = ok(host === "youtu.be" ? parts[0] : ["shorts", "embed", "live", "v"].includes(parts[0]) ? parts[1] : u.searchParams.get("v"), /^[\w-]{11}$/);
    return { site: "YouTube", url, embed: id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&rel=0&playsinline=1` : null, thumb: id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null, tall: parts[0] === "shorts" };
  }
  if (host === "instagram.com") {
    const i = parts.findIndex((p) => ["p", "reel", "reels", "tv"].includes(p)); const code = i >= 0 ? ok(parts[i + 1], /^[\w-]{5,40}$/) : null;
    return { site: "Instagram", url, embed: code ? `https://www.instagram.com/${parts[i] === "p" ? "p" : "reel"}/${code}/embed/` : null, thumb: null, tall: true };
  }
  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) {
    const i = parts.indexOf("video"); const id = ok(i >= 0 ? parts[i + 1] : parts[0] === "embed" ? parts.at(-1) : null, /^\d{8,25}$/);
    return { site: "TikTok", url, embed: id ? `https://www.tiktok.com/player/v1/${id}?autoplay=1&muted=1&loop=1&rel=0` : null, thumb: null, tall: true };
  }
  if (host === "facebook.com" || host === "fb.watch" || host === "fb.com") {
    return { site: "Facebook", url, embed: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false&autoplay=true&mute=true`, thumb: null, tall: parts.includes("reel") };
  }
  return null;
}
