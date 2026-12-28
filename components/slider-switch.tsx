import Link from "next/link"; import { sliderColors, sliderLines, sliderOn } from "@/lib/slider"; import { languages } from "@/lib/content"; import { toggleSlider } from "@/app/admin/actions"; import { DeliverySlider } from "./delivery-slider";
// Top of the slider's admin page: the on/off switch and a preview in the chosen language.
export function SliderSwitch({ lang }: { lang: string }) {
  const on = sliderOn(), lines = sliderLines(lang), dir = languages().find((l) => l.code === lang)?.dir;
  return <><form action={toggleSlider} className="card p-5 mb-6 flex items-center justify-between gap-5"><input type="hidden" name="on" value={on ? "0" : "1"} /><input type="hidden" name="lang" value={lang} />
    <div className="min-w-0"><h2 id="sl-switch" className="font-headline text-headline-sm">Free delivery slider: {on ? "On" : "Off"}</h2><p id="sl-help" className="text-body-sm text-light-on-surface-variant">{on ? "Customers see the moving line at the top of every page." : "The moving line is hidden on the whole site."} The change is live at once.</p></div>
    <button type="submit" role="switch" aria-checked={on} aria-labelledby="sl-switch" aria-describedby="sl-help" className={`relative shrink-0 w-14 h-8 rounded-full border transition-colors ${on ? "bg-light-primary border-light-primary" : "bg-light-surface-container border-light-outline"}`}><span aria-hidden className={`absolute top-1/2 -translate-y-1/2 w-6 h-6 rounded-full transition-all ${on ? "end-1 bg-light-on-primary" : "start-1 bg-light-outline"}`} /></button></form>
    <section aria-labelledby="sl-preview" className="card p-5 mb-6 flex flex-col gap-3"><h2 id="sl-preview" className="font-headline text-headline-sm">Preview</h2>
      {lines.length ? <div dir={dir} lang={lang} className="rounded-sm overflow-hidden"><DeliverySlider lines={lines} colors={sliderColors()} /></div> : <p role="status">Nothing to show: no free delivery is set in Shipping, so customers do not see the slider.</p>}
      <p className="text-body-sm">The order amount and number of bottles come from <Link className="underline" href="/admin/shipping">Shipping</Link>. If both are set there, the slider shows both lines.</p></section></>;
}
