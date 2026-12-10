import { img, money, type Item } from "@/lib/content"; import { Pic } from "@/components/ui";
// A hidden product ticked "Show as Coming soon": looks like a product card, with a badge on the picture.
// It has no link, no buy buttons and no stock line, because the product cannot be opened or ordered yet.
export function SoonCard({ p, lang, badge, as: H = "h3" }: { p: Item; lang: string; badge: string; as?: "h2" | "h3" }) {
  return <article className="card overflow-hidden flex flex-col">
    <div className="relative"><Pic img={img(p.data.images?.[0], lang)} className="aspect-[4/5] !rounded-none" sizes="(min-width:1024px) 33vw, 100vw" /><span className="absolute top-3 start-3 rounded-full bg-light-primary text-light-on-primary px-4 py-1.5 font-label text-label-md uppercase tracking-widest shadow-lg">{badge}</span></div>
    <div className="p-gutter-lg flex flex-col gap-gutter-sm flex-1"><H className="font-headline text-headline-md">{p.t("name")}</H>{p.t("tagline") && <p className="font-body text-body-md text-light-on-surface-variant">{p.t("tagline")}</p>}
      <div className="flex items-center justify-between gap-gutter-sm py-gutter-sm">{money(p.data.price, lang) ? <span className="price">{money(p.data.price, lang)}</span> : <span />}{p.t("size") && <span className="chip">{p.t("size")}</span>}</div>
      <span aria-hidden className="mt-auto btn2 !py-3 opacity-60 cursor-not-allowed text-center">{badge}</span></div>
  </article>;
}
