import fs from "node:fs/promises"; import path from "node:path";
import { DEFAULTS, UPLOADS } from "@/lib/db";
const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".otf": "font/otf" };
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params; const type = TYPES[path.extname(file)];
  if (!type || !/^[a-z0-9-]+\.[a-z0-9]+$/.test(file)) return new Response("Not found", { status: 404 });
  for (const dir of [UPLOADS, DEFAULTS]) try { return new Response(new Uint8Array(await fs.readFile(path.join(dir, file))), { headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" } }); } catch {}
  return new Response("Not found", { status: 404 });
}
