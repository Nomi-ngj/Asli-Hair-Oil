import { pageText } from "@/lib/content"; import { Hero } from "@/components/ui"; import { TrackOrder } from "@/components/track"; import { pageMeta } from "@/lib/seo";
type P = { params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export async function generateMetadata({ params }: P) { return pageMeta("track", (await params).lang, "/track", true); }
export default async function Page({ params, searchParams }: P) {
  const { lang } = await params; const t = pageText("track", lang); const ref = (await searchParams).ref;
  return <><Hero small kicker={t.kicker} title={t.title} text={t.text} /><TrackOrder t={t} start={typeof ref === "string" ? ref.slice(0, 30) : ""} currency={pageText("cart", lang).currency} /></>;
}
