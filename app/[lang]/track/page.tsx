import { pageText } from "@/lib/content"; import { Hero } from "@/components/ui"; import { TrackOrder } from "@/components/track"; import { pageMeta } from "@/lib/seo";
type P = { params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export async function generateMetadata({ params }: P) { return pageMeta("track", (await params).lang, "/track", true); }
export default async function Page({ params, searchParams }: P) {
  const { lang } = await params; const t = pageText("track", lang); const q = await searchParams; const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v ?? "").replace(/&/g, "").trim();
  return <><Hero small kicker={t.kicker} title={t.title} text={t.text} /><TrackOrder t={t} start={one(q.ref).slice(0, 30)} startPhone={one(q.phone).slice(0, 40)} currency={pageText("cart", lang).currency} /></>;
}
