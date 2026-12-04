import { img, items, pageImg, pageText } from "@/lib/content"; import { Ingredients } from "@/components/cart"; import { base, crumbs, Json, pageMeta } from "@/lib/seo";
type P = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: P) { return pageMeta("ingredients", (await params).lang, "/ingredients"); }
export default async function Page({ params }: P) {
  const { lang } = await params; const all = items("ingredient", lang);
  const ui = pageText("ui", lang), root = await base();
  return <><Json data={crumbs(root, lang, [[ui.home, ""], [ui.ingredients, "/ingredients"]])} /><Ingredients hero={pageImg("ingredients", "heroImage", lang)} t={pageText("ingredients", lang)} cats={items("category", lang).map((c) => ({ id: c.id, name: c.t("name"), kicker: c.t("kicker"), note: c.t("note"), style: c.data.style, list: all.filter((i) => Number(i.data.category) === c.id).map((i) => ({ id: i.id, name: i.t("name"), part: i.t("part"), text: i.t("description"), img: img(i.data.image, lang) })) })).filter((c) => c.list.length)} /></>;
}
