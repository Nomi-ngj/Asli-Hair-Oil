import Link from "next/link"; import { allSlides, sliderOn } from "@/lib/slider"; import { defaultLang, languages, rawTexts } from "@/lib/content"; import { toggleSlider } from "@/app/admin/actions"; import { DeliverySlider } from "./delivery-slider";
// Top of the Sliders list in admin: one switch for all sliders together. Each slider also has its own Show or Hide.
export function SliderSwitch() {
  const on = sliderOn();
  return <form action={toggleSlider} className="card p-5 mb-6 flex items-center justify-between gap-5"><input type="hidden" name="on" value={on ? "0" : "1"} />
    <div className="min-w-0"><h2 id="sl-switch" className="font-headline text-headline-sm">All sliders: {on ? "On" : "Off"}</h2><p id="sl-help" className="text-body-sm text-light-on-surface-variant">{on ? "Customers see every slider below that is set to Show." : "No slider is on the site, whatever is set below."} The change is live at once.</p></div>
    <button type="submit" role="switch" aria-checked={on} aria-labelledby="sl-switch" aria-describedby="sl-help" className={`relative shrink-0 w-14 h-8 rounded-full border transition-colors ${on ? "bg-light-primary border-light-primary" : "bg-light-surface-container border-light-outline"}`}><span aria-hidden className={`absolute top-1/2 -translate-y-1/2 w-6 h-6 rounded-full transition-all ${on ? "end-1 bg-light-on-primary" : "start-1 bg-light-outline"}`} /></button></form>;
}
// How one slider looks, why it is not on the site if something stops it, and the languages it still needs a text for.
export function SliderPreview({ id, lang }: { id: number; lang?: string }) {
  const d = defaultLang().code, l = languages().find((x) => x.code === (lang ?? d))!, s = allSlides(l.code).find((x) => x.id === id); if (!s) return null;
  const missing = languages().filter((x) => x.code !== d && !rawTexts(x.code).get(`item.${id}.text`));
  return <div className="basis-full min-w-0 flex flex-col gap-2">{s.text && <div dir={l.dir} lang={l.code} className="rounded-sm overflow-hidden"><DeliverySlider text={s.text} colors={s.colors} /></div>}
    {s.why && <p className="text-body-sm text-light-error">Customers do not see this one: {s.why}. <Link className="underline" href="/admin/shipping">Shipping</Link></p>}
    {missing.length > 0 && <p className="text-body-sm">Still needs a text in: {missing.map((x, i) => <span key={x.code}>{i > 0 && ", "}<Link className="underline" href={`/admin/items/slider/${id}?lang=${x.code}`}>{x.name}</Link></span>)}. Until then its {defaultLang().name} text is shown there.</p>}</div>;
}
