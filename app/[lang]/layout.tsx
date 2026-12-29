import "../globals.css";
import { notFound } from "next/navigation"; import Link from "next/link";
import { defaultLang, items, languages, pageText } from "@/lib/content"; import { themeCss } from "@/lib/theme"; import { fontClass } from "@/lib/fonts"; import { currentAdmin } from "@/lib/auth";
import { base, Json, logoCss, logoUrl } from "@/lib/seo"; import { Header, Site } from "@/components/cart"; import { Leaf } from "@/components/ui"; import { Motion } from "@/components/motion"; import { shopNumber, socialUrl } from "@/lib/whatsapp"; import { MessageCircle } from "lucide-react"; import { Analytics } from "@/components/analytics"; import { tags } from "@/lib/analytics"; import { addToCartOn } from "@/lib/add-to-cart"; import { DeliverySlider } from "@/components/delivery-slider"; import { slides } from "@/lib/slider"; import { Steps } from "@/components/steps";
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) { const { lang } = await params; const l = languages().some((x) => x.code === lang) ? lang : defaultLang().code; const t = pageText("home", l); return { metadataBase: new URL(await base()), title: t.seo, description: t.seoDesc, icons: { icon: logoUrl(), apple: logoUrl() } }; }
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params; const all = languages(); const L = all.find((l) => l.code === lang);
  const admin = !!(await currentAdmin()); if (!L || (!L.enabled && !admin)) notFound(); const tg = tags();
  const t = pageText("site", lang), off = pageText("offtag", lang), ui: Record<string, string> = { ...pageText("ui", lang), offText: off.text, offBack: off.back, offInk: off.ink }, wa = pageText("whatsapp", lang), shop = shopNumber(), waTo = wa.chat !== "off" ? shop : null; const a = "font-body text-body-md opacity-90 hover:text-light-secondary transition-colors";
  const root = await base(), same = items("social", lang).map(socialUrl).filter(Boolean), guides = items("guide", lang).length > 0;
  const org = { "@graph": [{ "@type": "Organization", "@id": `${root}/#org`, name: t.brand, url: root, logo: `${root}${logoUrl()}`, areaServed: "PK", ...(same.length ? { sameAs: same } : {}) }, { "@type": "WebSite", "@id": `${root}/#site`, name: t.brand, url: `${root}/${lang}`, inLanguage: lang, publisher: { "@id": `${root}/#org` } }] };
  // suppressHydrationWarning: browser extensions (Grammarly, password managers, colour pickers) add attributes to
  // <html> and <body> before React loads. It only covers these two tags' own attributes, nothing inside them.
  return <html lang={lang} dir={L.dir} className={fontClass} suppressHydrationWarning><head><style dangerouslySetInnerHTML={{ __html: themeCss(L) + logoCss() }} /></head>
    <body suppressHydrationWarning className="bg-light-surface text-light-on-surface font-body antialiased selection:bg-light-primary selection:text-light-on-primary min-h-screen flex flex-col">
      <Json data={org} /><Site canAdd={addToCartOn()} ui={ui} lang={lang} wa={waTo ? waTo.slice(1) : null}><Motion on={t.motion !== "off"} /><Analytics ga4={tg.ga4} meta={tg.meta} tiktok={tg.tiktok} clarity={tg.clarity} currency="PKR" /><Steps />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:p-3 focus:bg-light-surface">{ui.skip}</a>
        {!L.enabled && <p className="bg-light-secondary text-light-on-secondary text-center text-body-sm py-1">{ui.previewLang}</p>}
        {slides(lang).map((s) => <DeliverySlider key={s.id} text={s.text} colors={s.colors} />)}
        <div className="bg-light-primary text-light-on-primary"><div className="wrap py-2 flex items-center justify-center gap-gutter-md text-center"><span className="font-label text-label-sm uppercase tracking-widest text-light-secondary">{t.announce}</span><span className="hidden sm:inline font-body text-body-sm opacity-90">· {t.announce2}</span></div></div>
        <Header brand={t.brand} langs={all.filter((l) => l.enabled || l.code === lang).map(({ code, name, dir }) => ({ code, name, dir }))} />
        <main id="main" className="flex-1">{children}</main>
        <footer className="bg-forest-green text-light-on-primary border-t-2 border-light-secondary pt-section pb-gutter-xl"><div className="wrap">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl pb-gutter-xl border-b border-light-secondary">
            <div className="md:col-span-4 flex flex-col gap-gutter-md"><div className="flex items-center gap-gutter-sm"><Leaf className="w-6 h-6 text-light-secondary shrink-0" /><span className="font-headline text-headline-md tracking-widest uppercase">{t.brand}</span></div><p className="font-headline text-headline-sm italic text-light-secondary">{t.footTag}</p><p className="font-body text-body-sm opacity-85 max-w-xs text-pretty">{t.footText}</p></div>
            <div className="md:col-span-3 flex flex-col gap-gutter-sm"><span className="kick-gold">{ui.quickLinks}</span>{[["product", ui.shop], ["ingredients", ui.ingredients], ["about", ui.about], ...(guides ? [["guides", ui.guides]] : []), ["contact", ui.contactUs], ["track", ui.trackOrder]].map(([p, l]) => p === "track" ? <a key={p} href={`/${lang}/${p}`} className={a}>{l}</a> : <Link key={p} href={`/${lang}/${p}`} className={a}>{l}</Link>)}</div>
            <div className="md:col-span-2 flex flex-col gap-gutter-sm"><span className="kick-gold">{ui.social}</span>{items("social", lang).map((s) => socialUrl(s) ? <a key={s.id} href={socialUrl(s)} target="_blank" rel="noopener noreferrer" className={a}>{s.t("name")}</a> : <span key={s.id} className="font-body text-body-md opacity-90">{s.t("name")}</span>)}</div>
            <div className="md:col-span-3 flex flex-col gap-gutter-sm"><span className="kick-gold">{ui.policies}</span>{items("policy", lang).map((p) => <Link key={p.id} href={`/${lang}/policy/${p.data.slug}`} className={a}>{p.t("title")}</Link>)}</div>
          </div>
          <div className="pt-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-md text-center"><span className="font-body text-body-sm opacity-80">{t.copyright}</span><span className="font-mono text-mono-sm text-light-secondary">{t.footNote}</span></div>
        </div></footer>
      {waTo && <a href={`https://wa.me/${waTo.slice(1)}?text=${encodeURIComponent(wa.chatText)}`} target="_blank" rel="noopener noreferrer" aria-label={wa.chatLabel} title={wa.chatLabel} data-wa-float className="group fixed bottom-5 end-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#25D366] text-[#06301A] shadow-xl ps-3.5 pe-3.5 lg:group-hover:pe-5 py-3.5 font-label text-label-md hover:bg-[#1ebe5b] transition-colors"><MessageCircle size={24} aria-hidden /><span className="hidden lg:group-hover:inline">{wa.chatLabel}</span></a>}
      </Site></body></html>;
}
