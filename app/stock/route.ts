// Live stock for the shop pages: how many of each product are left (null = not counted, 0 = can't be ordered).
// Product pages and the cart ask for this every 30 seconds while they are open (see Site in components/cart.tsx).
import { db } from "@/lib/db"; import { available, stockOf } from "@/lib/packs";
export const dynamic = "force-dynamic";
function counts() {
  const out: Record<number, number | null> = {};
  for (const r of db().prepare("select id,data from items where type='product' and published=1").all() as { id: number; data: string }[]) { const d = JSON.parse(r.data); out[r.id] = available(d) ? stockOf(d) : 0; }
  return JSON.stringify(out);
}
export const GET = () => new Response(counts(), { headers: { "Cache-Control": "no-store", "Content-Type": "application/json" } });
