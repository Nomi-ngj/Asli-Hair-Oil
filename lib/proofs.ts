import "server-only";
// Payment screenshots that customers upload at checkout (or later on the tracking page). They are kept outside the
// public uploads folder, so only a signed-in admin can see them (at /admin/proof/...). Each picture is re-saved as a
// JPG, which also removes anything hidden inside the file and the photo's location data.
import crypto from "node:crypto"; import fs from "node:fs/promises"; import path from "node:path"; import sharp from "sharp";
import { DATA } from "./db";
export const PROOFS = path.join(DATA, "proofs");
export const MAX_PROOF = 10 * 1024 * 1024;
export const isProofName = (s: string) => /^[a-f0-9]{24}\.jpg$/.test(s);
export type Proof = { file: string; at: string };
export const proofsOf = (o: { proofs?: string | null }) => { try { const a = JSON.parse(o.proofs || "[]"); return Array.isArray(a) ? (a as Proof[]).filter((p) => isProofName(String(p?.file))) : []; } catch { return []; } };
export async function saveProof(file: unknown): Promise<string | null> {
  if (!(file instanceof Blob) || !file.size || file.size > MAX_PROOF + 1024 * 1024) return null;
  try {
    const out = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 60_000_000 }).rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
    const name = crypto.randomBytes(12).toString("hex") + ".jpg"; await fs.mkdir(PROOFS, { recursive: true }); await fs.writeFile(path.join(PROOFS, name), out); return name;
  } catch { return null; }
}
export const dropProof = (name: string) => (isProofName(name) ? fs.unlink(path.join(PROOFS, name)).catch(() => {}) : Promise.resolve());
