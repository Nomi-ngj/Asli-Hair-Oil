// Live stock for the shop pages: how many of each product are left (null = not counted, 0 = can't be ordered).
// ?live=1 keeps the connection open and sends the numbers again whenever they change (an order, a cancel, an admin edit),
// so "Only n left" and the quantity limits stay right without reloading the page.
import { db } from "@/lib/db"; import { available, stockOf } from "@/lib/packs";
export const dynamic = "force-dynamic";
function counts() {
  const out: Record<number, number | null> = {};
  for (const r of db().prepare("select id,data from items where type='product' and published=1").all() as { id: number; data: string }[]) { const d = JSON.parse(r.data); out[r.id] = available(d) ? stockOf(d) : 0; }
  return JSON.stringify(out);
}
const NO_CACHE = { "Cache-Control": "no-store" };
export async function GET(req: Request) {
  if (new URL(req.url).searchParams.get("live") !== "1") return new Response(counts(), { headers: { ...NO_CACHE, "Content-Type": "application/json" } });
  const enc = new TextEncoder(); let last = ""; let timer: ReturnType<typeof setInterval> | undefined; let ping = 0;
  const stream = new ReadableStream({
    start(c) {
      const send = () => { try { const now = counts(); if (now !== last) { last = now; c.enqueue(enc.encode(`data: ${now}\n\n`)); } else if (++ping % 10 === 0) c.enqueue(enc.encode(": ping\n\n")); } catch { stop(); } };
      const stop = () => { clearInterval(timer); try { c.close(); } catch {} };
      c.enqueue(enc.encode("retry: 5000\n\n")); send(); timer = setInterval(send, 2000);
      req.signal.addEventListener("abort", stop);
      setTimeout(stop, 10 * 60 * 1000); // the browser reconnects by itself; this stops forgotten connections piling up
    },
    cancel() { clearInterval(timer); },
  });
  return new Response(stream, { headers: { ...NO_CACHE, "Content-Type": "text/event-stream", Connection: "keep-alive", "X-Accel-Buffering": "no" } });
}
