import { defaultLang } from "@/lib/content";
export const dynamic = "force-dynamic";
export function GET() { return new Response(null, { status: 307, headers: { Location: `/${defaultLang().code}` } }); }
