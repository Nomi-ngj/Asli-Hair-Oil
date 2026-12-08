import { items, pageImg, pageText } from "@/lib/content"; import { ContactForm } from "@/components/contact-form"; import { Faqs, Hero, Txt } from "@/components/ui"; import { faqData, Json, pageMeta } from "@/lib/seo";
type P = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: P) { return pageMeta("contact", (await params).lang, "/contact"); }
export default async function Contact({ params }: P) {
  const { lang } = await params; const t = pageText("contact", lang); const val = "font-body text-body-md text-light-on-surface-variant";
  const faqs = items("faq", lang).filter((f) => f.data.contact).map((f) => ({ q: f.t("question"), a: f.t("answer") }));
  return <><Json data={faqData(faqs)} />
    <Hero kicker={t.kicker} title={t.title} text={t.text} img={pageImg("contact", "heroImage", lang)} />
    <section className="wrap py-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start"><div className="lg:col-span-7 card p-gutter-lg sm:p-gutter-xl"><h2 className="font-headline text-headline-md mb-gutter-lg">{t.formTitle}</h2><ContactForm /></div>
      <div className="lg:col-span-5 flex flex-col gap-gutter-lg"><div className="card p-gutter-lg flex flex-col gap-gutter-md"><span className="kick">{t.channels}</span>{[[t.waLabel, t.wa], [t.emailLabel, t.email], [t.hoursLabel, t.hours]].filter(([, v]) => v.trim()).map(([l, v]) => <div key={l} className="flex flex-col gap-gutter-xs border-b last:border-0 border-light-outline-variant pb-gutter-sm"><span className="font-title text-title-md">{l}</span><Txt className={val}>{v}</Txt></div>)}</div>
        <div className="card p-gutter-lg flex flex-col gap-gutter-sm"><span className="kick">{t.socialTitle}</span><p className="font-body text-body-sm text-light-on-surface-variant">{t.socialText}</p><div className="flex flex-wrap gap-gutter-md pt-gutter-xs lbl uppercase tracking-wider">{items("social", lang).map((s) => s.data.url ? <a key={s.id} href={s.data.url} target="_blank" rel="noopener noreferrer" className="border-b border-light-secondary hover:text-light-tertiary">{s.t("name")}</a> : <span key={s.id}>{s.t("name")}</span>)}</div></div></div></section>
    <section id="faq" className="bg-light-surface-container-low border-t border-light-outline-variant py-section"><div className="wrap grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start"><div className="lg:col-span-4 flex flex-col gap-gutter-sm"><span className="kick">{t.faqKicker}</span><h2 className="h2">{t.faqTitle}</h2></div><div className="lg:col-span-8"><Faqs list={faqs} /></div></div></section>
  </>;
}
