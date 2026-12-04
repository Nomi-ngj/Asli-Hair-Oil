import Link from "next/link"; import { img, items, pageImg, pageText } from "@/lib/content"; import { Hero, Pic } from "@/components/ui"; import { base, crumbs, Json, pageMeta } from "@/lib/seo";
type P = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: P) { return pageMeta("guides", (await params).lang, "/guides"); }
export default async function Guides({ params }: P) {
  const { lang } = await params; const t = pageText("guides", lang), ui = pageText("ui", lang), root = await base();
  return <><Json data={crumbs(root, lang, [[ui.home, ""], [ui.guides, "/guides"]])} /><Hero kicker={t.kicker} title={t.title} text={t.text} img={pageImg("guides", "heroImage", lang)} />
    <section className="wrap py-section grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">{items("guide", lang).map((g) => <Link key={g.id} href={`/${lang}/guides/${g.data.slug}`} className="group card overflow-hidden flex flex-col"><Pic img={img(g.data.image, lang)} className="aspect-[16/9] !rounded-none" zoom /><div className="p-gutter-lg flex flex-col gap-gutter-sm flex-1"><h2 className="font-headline text-headline-md">{g.t("title")}</h2><p className="font-body text-body-md text-light-on-surface-variant">{g.t("excerpt")}</p><span className="mt-auto pt-gutter-sm font-label text-label-lg uppercase tracking-widest text-light-tertiary">{ui.readGuide}</span></div></Link>)}</section></>;
}
