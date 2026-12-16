"use server";
// Deleting orders: only a super admin may, one at a time (order details page) or many at once (ticked on the orders list).
// A deleted order is gone for good: it disappears from the orders list, Sales and Analytics, and its payment screenshots
// are removed from the server. Bottles of an order that had not left yet (new, confirmed or packed) go back in stock;
// bottles of a shipped or delivered order stay out, and a cancelled order's bottles were already put back.
import { redirect } from "next/navigation"; import { revalidatePath } from "next/cache";
import { db } from "@/lib/db"; import { requireSuper } from "@/lib/auth"; import { moveStock } from "@/lib/stock"; import { dropProof, proofsOf } from "@/lib/proofs";

const RESTOCK = new Set(["new", "confirmed", "packed"]);
const MAX = 500;
// Back to the orders list with the same search and filters, without the old message or open screenshot.
const listBack = (v: FormDataEntryValue | null) => { const b = typeof v === "string" ? v.trim() : ""; if (!/^\/admin\/orders(\?[^#]*)?$/.test(b)) return "/admin/orders"; const u = new URL(b, "http://x"); for (const k of ["ok", "error", "open"]) u.searchParams.delete(k); return u.pathname + u.search; };
const go = (url: string, msg: string, bad = false): never => { revalidatePath("/", "layout"); redirect(`${url}${url.includes("?") ? "&" : "?"}${bad ? "error" : "ok"}=${encodeURIComponent(msg)}`); };

export async function deleteOrders(f: FormData) {
  // "back" is the list page (with its search and filters); a delete from the details page also comes back to the list.
  const back = listBack(f.get("back"));
  await requireSuper(back, "Only a super admin can delete orders. Ask a super admin to do it.");
  const ids = [...new Set(f.getAll("ids").map((v) => Number(v)).filter((n) => Number.isInteger(n) && n > 0))].slice(0, MAX);
  if (!ids.length) return go(back, "Tick the orders to delete first.", true);
  type Row = { id: number; ref: string; status: string; lines: string; proofs: string | null };
  const files: string[] = []; let restocked = 0;
  const gone = db().transaction(() => {
    const done: string[] = [];
    for (const id of ids) {
      const o = db().prepare("select id,ref,status,lines,proofs from orders where id=?").get(id) as Row | undefined; if (!o) continue;
      if (RESTOCK.has(o.status)) { try { moveStock(JSON.parse(o.lines), 1, "delete", o.ref); restocked++; } catch { /* broken lines: nothing to put back */ } }
      for (const p of proofsOf(o)) files.push(p.file);
      db().prepare("delete from orders where id=?").run(id); done.push(o.ref);
    }
    return done;
  }).immediate();
  for (const file of files) await dropProof(file); // after the database change, so a failed delete keeps the screenshots
  if (!gone.length) return go(back, "Those orders were already deleted.", true);
  const what = gone.length === 1 ? `${gone[0]} deleted` : `${gone.length} orders deleted`;
  const stock = !restocked ? "" : gone.length === 1 ? " Its bottles are back in stock." : restocked === gone.length ? " Their bottles are back in stock." : ` Bottles from the ${restocked} that had not been shipped yet are back in stock.`;
  go(back, `${what}.${stock}`);
}
