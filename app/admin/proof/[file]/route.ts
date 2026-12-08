import fs from "node:fs/promises"; import path from "node:path";
import { currentAdmin } from "@/lib/auth"; import { PROOFS, isProofName } from "@/lib/proofs";
export const dynamic = "force-dynamic";
// A customer's payment screenshot. Only for a signed-in admin.
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  if (!(await currentAdmin())) return new Response("Sign in first", { status: 401 });
  const { file } = await params; if (!isProofName(file)) return new Response("Not found", { status: 404 });
  try { const b = await fs.readFile(path.join(PROOFS, file)); return new Response(new Uint8Array(b), { headers: { "Content-Type": "image/jpeg", "Content-Length": String(b.length), "Cache-Control": "private, no-store" } }); }
  catch { return new Response("Not found", { status: 404 }); }
}
