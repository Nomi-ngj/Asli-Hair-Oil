import fs from "node:fs/promises"; import path from "node:path"; import sharp from "sharp";
import { db, DEFAULTS, UPLOADS } from "@/lib/db";
// Pictures for link previews (WhatsApp, Facebook, Google): always a 1200x630 JPG. "logo" is the square logo.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const head = { "Cache-Control": "public, max-age=86400" };
  // The logo chosen under Header and footer in admin, or the built-in leaf icon (assets/icon.svg) when none is chosen.
  if (id === "logo") { const lg = db().prepare("select m.file from settings s join media m on m.id=cast(s.value as integer) where s.key='page.site.logo'").get() as { file: string } | undefined;
    if (lg) for (const dir of [UPLOADS, DEFAULTS]) try { const b = await fs.readFile(path.join(dir, path.basename(lg.file))); return new Response(new Uint8Array(await sharp(b).resize(512, 512, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()), { headers: { ...head, "Content-Type": "image/png" } }); } catch {} }
  if (id === "logo") return new Response(new Uint8Array(await sharp(path.join(process.cwd(), "assets", "icon.svg"), { density: 600 }).resize(512, 512, { fit: "contain", background: "#0E3A2A" }).flatten({ background: "#0E3A2A" }).png().toBuffer()), { headers: { ...head, "Content-Type": "image/png" } });
  const m = /^\d+$/.test(id) ? db().prepare("select file from media where id=?").get(Number(id)) as { file: string } | undefined : undefined;
  if (m) for (const dir of [UPLOADS, DEFAULTS]) try { const b = await fs.readFile(path.join(dir, path.basename(m.file))); return new Response(new Uint8Array(await sharp(b).resize(1200, 630, { fit: "cover", position: "centre" }).jpeg({ quality: 82 }).toBuffer()), { headers: { ...head, "Content-Type": "image/jpeg" } }); } catch {}
  return new Response("Not found", { status: 404 });
}
