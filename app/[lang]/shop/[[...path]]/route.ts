// The shop is now called Products: old /shop links (and their filters) move to /product for good.
import type { NextRequest } from "next/server";
export async function GET(req: NextRequest, { params }: { params: Promise<{ lang: string; path?: string[] }> }) {
  const { lang, path = [] } = await params;
  // a relative address keeps the visitor on the same host name
  const to = `/${encodeURIComponent(lang)}/product${path.map((p) => `/${encodeURIComponent(p)}`).join("")}${req.nextUrl.search}`;
  return new Response(null, { status: 308, headers: { Location: to } });
}
