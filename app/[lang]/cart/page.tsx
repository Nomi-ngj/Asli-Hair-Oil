import { img, items, pageText } from "@/lib/content"; import { areas, quotes, ship } from "@/lib/shipping"; import { CartPage } from "@/components/cart"; import { pageMeta } from "@/lib/seo";
type P = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: P) { return pageMeta("cart", (await params).lang, "/cart", true); }
export default async function Page({ params }: P) {
  const { lang } = await params; const t = pageText("cart", lang);
  return <CartPage t={t} currency={t.currency} cities={((a) => quotes().map((q) => ({ name: q.name, fee: q.fee, areas: a[q.name] ?? [] })))(areas())} freeFrom={ship().freeFrom} payments={items("payment", lang).map((p) => ({ id: p.id, name: p.t("name") }))} products={items("product", lang).map((p) => ({ id: p.id, name: p.t("name"), size: p.t("size"), price: p.data.price ?? null, inStock: !!p.data.inStock, img: img(p.data.images?.[0], lang), href: `/${lang}/shop/${p.data.slug}` }))} />;
}
