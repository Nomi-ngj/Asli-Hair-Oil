import Link from "next/link"; import { notFound } from "next/navigation"; import { ITEM_TYPES, PAGES } from "@/lib/schema"; import { requireAdmin } from "@/lib/auth"; import { defaultLang, img, items, media, settings } from "@/lib/content"; import { Input, LangTabs, Note, pickLang, Title, type SP } from "@/lib/admin-view"; import { SliderSwitch } from "@/components/slider-switch"; import { savePage } from "../../../actions";
// Pictures that show on a page but belong to a list (each product, ingredient, guide or review has its own).
// They are shown here with a link to each one, so every picture on a page can be found from that page.
const LISTS: Record<string, [type: string, where: string][]> = {
  home: [["product", "Featured product, slider and the pinned bottle: each product's first picture"], ["ingredient", "Ingredient cards: each ingredient's home page picture, or its picture"], ["guide", "Guide cards"], ["review", "Customer reviews"]],
  shop: [["product", "Product cards: each product's first picture"]],
  product: [["product", "Product gallery: each product's pictures"], ["review", "Customer reviews"]],
  ingredients: [["ingredient", "Ingredient pictures"]],
  guides: [["guide", "Guide pictures (also the top picture of each guide)"]],
  reviews: [["review", "Customer review photos and video covers"]],
  cart: [["product", "Pictures in the bag: each product's first picture"]],
};
const firstPic = (d: Record<string, any>) => d.homeImage ?? d.image ?? d.images?.[0];
export default async function P({ params, searchParams }: { params: Promise<{ page: string }>; searchParams: SP }) {
  await requireAdmin(); const { page } = await params; const P = Object.hasOwn(PAGES, page) ? PAGES[page] : null; if (!P) notFound(); const sp = await searchParams; const lang = pickLang(sp.lang); const d = defaultLang().code;
  const pics = P.fields.filter((f) => f.kind === "image"), texts = P.fields.filter((f) => f.kind !== "image");
  const value = (f: (typeof P.fields)[number]) => f.i18n ? undefined : settings()[`page.${page}.${f.name}`] ?? (f.kind === "image" ? media().find((m) => m.key === f.def)?.id : f.def);
  const lists = (LISTS[page] ?? []).map(([type, where]) => ({ type, where, label: ITEM_TYPES[type]?.plural ?? type, list: items(type, d, true).map((i) => ({ id: i.id, name: i.t(ITEM_TYPES[type]?.title ?? "name") || `#${i.id}`, pic: img(firstPic(i.data), d) })) }));
  return <><Title help={page === "slider" ? "The moving line at the top of the website. The switch and colours are shared by all languages; the texts are for each language." : "Pictures and numbers are shared by all languages."}>{P.label}</Title><Note sp={sp} /><LangTabs lang={lang} href={`/admin/pages/${page}`} />{page === "slider" && <SliderSwitch lang={lang} />}
    <form key={lang} action={savePage} className="card p-5 flex flex-col gap-5"><input type="hidden" name="page" value={page} /><input type="hidden" name="lang" value={lang} />
      {pics.length > 0 && <section aria-labelledby="pics" className="flex flex-col gap-5 pb-5 border-b border-light-outline-variant"><div><h2 id="pics" className="font-headline text-headline-sm">Pictures on this page</h2><p className="text-body-sm text-light-on-surface-variant">Upload a new picture or choose one from Pictures, then press Save. An uploaded picture is also added to Pictures.</p></div>
        {pics.map((f) => <Input key={f.name} f={f} lang={lang} tkey={`page.${page}.${f.name}`} def={f.def} value={value(f)} optional={!f.def} upload />)}</section>}
      {texts.length > 0 && pics.length > 0 && <h2 className="font-headline text-headline-sm">Text</h2>}
      {texts.map((f) => <Input key={f.name} f={f} lang={lang} tkey={`page.${page}.${f.name}`} def={f.def} value={value(f)} />)}<button className="btn self-end sticky bottom-4">Save</button></form>
    {lists.length > 0 && <section aria-labelledby="more" className="card p-5 mt-6 flex flex-col gap-5"><div><h2 id="more" className="font-headline text-headline-sm">More pictures on this page</h2><p className="text-body-sm text-light-on-surface-variant">These belong to a list. Press one to change its picture.</p></div>
      {lists.map((l) => <div key={l.type} className="flex flex-col gap-2"><div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="lbl">{l.label}</h3><Link href={`/admin/items/${l.type}`} className="underline text-body-sm">All {l.label.toLowerCase()}</Link></div><p className="text-body-sm text-light-on-surface-variant">{l.where}</p>
        {l.list.length ? <ul className="flex flex-wrap gap-3">{l.list.map((i) => <li key={i.id}><Link href={`/admin/items/${l.type}/${i.id}`} className="flex flex-col items-center gap-1 w-24 text-body-sm text-center hover:underline">{i.pic ? <img src={i.pic.src} alt="" loading="lazy" className="w-24 h-24 object-cover rounded-sm" /> : <span className="w-24 h-24 card border-dashed flex items-center justify-center">No picture</span>}<span className="line-clamp-2">{i.name}</span></Link></li>)}</ul> : <p className="text-body-sm">None yet.</p>}</div>)}</section>}
  </>;
}
