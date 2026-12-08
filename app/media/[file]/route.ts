import fs from "node:fs/promises"; import path from "node:path";
import { DEFAULTS, UPLOADS } from "@/lib/db";
const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".otf": "font/otf", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".wav": "audio/wav", ".webm": "video/webm", ".mp4": "video/mp4", ".mov": "video/mp4" };
// Only the asked-for part of a file is read, so long videos do not have to be loaded whole.
async function part(file: string, start: number, end: number) { const h = await fs.open(file); try { const b = Buffer.alloc(end - start + 1); await h.read(b, 0, b.length, start); return b; } finally { await h.close(); } }
const CHUNK = 2 * 1024 * 1024;
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params; const type = TYPES[path.extname(file)];
  if (!type || !/^[a-z0-9-]+\.[a-z0-9]+$/.test(file)) return new Response("Not found", { status: 404 });
  for (const dir of [UPLOADS, DEFAULTS]) {
    const full = path.join(dir, file); let size: number; try { const st = await fs.stat(full); if (!st.isFile()) continue; size = st.size; } catch { continue; }
    const headers: Record<string, string> = { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable", "Accept-Ranges": "bytes" };
    // Voice notes and videos: Safari only plays them when parts of the file can be asked for.
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
    if (m && (m[1] || m[2])) {
      const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2])); const end = Math.min(m[1] && m[2] ? Number(m[2]) : size - 1, size - 1, start + CHUNK - 1);
      if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
      return new Response(new Uint8Array(await part(full, start, end)), { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) } });
    }
    return new Response(new Uint8Array(await fs.readFile(full)), { headers: { ...headers, "Content-Length": String(size) } });
  }
  return new Response("Not found", { status: 404 });
}
