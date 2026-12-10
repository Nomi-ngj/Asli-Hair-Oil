import { isSuper, requireAdmin } from "@/lib/auth"; import { languages } from "@/lib/content"; import { Note, one, Title, type SP } from "@/lib/admin-view";
import { allAreas, allCities, allCountries, countryName } from "@/lib/places"; import { countryIn, flag } from "@/lib/places-data"; import { ship } from "@/lib/shipping";
import { addCity, addCountry, saveAreas, saveCities, saveCountries, saveCountry } from "../../places-actions";
// Countries (calling codes at checkout, and where you deliver), then a country's cities, then a city's areas. Names in every language.
export default async function P({ searchParams }: { searchParams: SP }) {
  await requireAdmin(); const su = await isSuper(); const sp = await searchParams; const langs = languages(); const other = langs.filter((l) => l.code !== "en");
  const L = (code: string) => { const l = langs.find((x) => x.code === code)!; return `${l.name}${l.enabled ? "" : " (off)"}`; };
  const cityId = Number(one(sp.city)) || 0, city = allCities().find((c) => c.id === cityId), cc = city?.country ?? one(sp.country) ?? "", land = allCountries().find((c) => c.code === cc);
  const cell = "py-1 pe-2 align-top", inp = "field !py-1.5 !px-2 min-w-32";
  const missing = (rows: { names: Record<string, string> }[]) => other.map((l) => [l, rows.filter((r) => !r.names[l.code]).length] as const).filter(([, n]) => n);
  const head = <Title help="Customers choose their phone number's country code from the countries marked 'In phone list'. For the delivery address they choose a country you deliver to, then its city and area. Every name can be written in each language; an empty name shows the English one (countries show their usual name in that language).">Countries and places</Title>;

  if (city && land) { const list = allAreas().filter((a) => a.city === city.id).sort((a, b) => a.name.localeCompare(b.name)); const miss = missing(list);
    return <>{head}<Note sp={sp} /><p className="mb-4"><a className="underline" href="/admin/places">All countries</a> › <a className="underline" href={`/admin/places?country=${land.code}`}>{countryName(land, "en")}</a> › {city.name}</p>
      <form action={saveAreas} className="card p-5 flex flex-col gap-4"><input type="hidden" name="city" value={city.id} />
        <h2 className="font-headline text-headline-sm">Areas of {city.name} ({list.length})</h2>
        {miss.length > 0 && <p className="text-body-sm rounded-sm bg-light-surface-container px-3 py-2">Names still missing: {miss.map(([l, n]) => `${l.name} ${n}`).join(", ")}. Until they are filled in, customers see the English name.</p>}
        {list.length > 0 && <div className="overflow-x-auto"><table className="text-start"><thead><tr><th className="text-start">English (saved on orders)</th>{other.map((l) => <th key={l.code} className="text-start">{L(l.code)}</th>)}{su && <th className="text-start">Remove</th>}</tr></thead><tbody>
          {list.map((a) => <tr key={a.id} className="border-t border-light-outline-variant"><td className={cell}><input name={`name.${a.id}`} defaultValue={a.name} required maxLength={100} aria-label="English name" className={inp} /></td>{other.map((l) => <td key={l.code} className={cell}><input name={`n.${a.id}.${l.code}`} defaultValue={a.names[l.code] ?? ""} maxLength={100} dir={l.dir} placeholder={a.name} aria-label={`${a.name}: ${l.name}`} className={inp} /></td>)}{su && <td className={cell}><input type="checkbox" name={`del.${a.id}`} aria-label={`Remove ${a.name}`} className="w-5 h-5 mt-2" /></td>}</tr>)}
        </tbody></table></div>}
        <label className="lbl">Add areas, one per line. To give the other languages at once, add them after | in this order: English{other.map((l) => ` | ${l.name}`).join("")}<textarea name="add" rows={4} className="field mt-1" placeholder={`Gulshan-e-Iqbal${other.map(() => " | …").join("")}`} /></label>
        <button className="btn self-end">Save areas</button></form></>;
  }

  if (land) { const list = allCities().filter((c) => c.country === land.code).sort((a, b) => a.name.localeCompare(b.name)); const count = new Map<number, number>(); for (const a of allAreas()) count.set(a.city, (count.get(a.city) ?? 0) + 1); const miss = missing(list); const from = ship().from;
    return <>{head}<Note sp={sp} /><p className="mb-4"><a className="underline" href="/admin/places">All countries</a> › {countryName(land, "en")}</p>
      <form action={saveCountry} className="card p-5 flex flex-col gap-4 mb-6"><input type="hidden" name="code" value={land.code} />
        <h2 className="font-headline text-headline-sm">{flag(land.code)} {countryName(land, "en")} ({land.code})</h2>
        <div className="grid sm:grid-cols-2 gap-3"><label className="lbl">Calling code (digits only)<input name="dial" defaultValue={land.dial} required inputMode="numeric" pattern="[0-9]{1,7}" className="field mt-1" dir="ltr" /></label>
          {langs.map((l) => <label key={l.code} className="lbl">Name: {L(l.code)}<input name={`n.${l.code}`} defaultValue={land.names[l.code] ?? ""} placeholder={countryIn(land.code, l.code)} maxLength={100} dir={l.dir} className="field mt-1" /></label>)}</div>
        <label className="flex items-center gap-2"><input type="checkbox" name="phone" defaultChecked={!!land.phone} className="w-5 h-5 accent-light-primary" />In the phone list (customers can choose +{land.dial})</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="ship" defaultChecked={!!land.ship} className="w-5 h-5 accent-light-primary" />You deliver here (customers can choose it in the delivery address)</label>
        <button className="btn self-end">Save country</button></form>
      <form action={saveCities} className="card p-5 flex flex-col gap-4 mb-6"><input type="hidden" name="country" value={land.code} />
        <h2 className="font-headline text-headline-sm">Cities ({list.length})</h2>
        <p className="text-body-sm">The location (latitude and longitude) is used for delivery fees by distance. In Google Maps, right-click the city to see its two numbers. A country with no cities lets customers type their city.</p>
        {miss.length > 0 && <p className="text-body-sm rounded-sm bg-light-surface-container px-3 py-2">Names still missing: {miss.map(([l, n]) => `${l.name} ${n}`).join(", ")}. Until they are filled in, customers see the English name.</p>}
        {list.length > 0 && <div className="overflow-x-auto"><table className="text-start"><thead><tr><th className="text-start">English (saved on orders)</th>{other.map((l) => <th key={l.code} className="text-start">{L(l.code)}</th>)}<th className="text-start">Latitude</th><th className="text-start">Longitude</th><th className="text-start">Areas</th>{su && <th className="text-start">Remove</th>}</tr></thead><tbody>
          {list.map((c) => <tr key={c.id} className="border-t border-light-outline-variant"><td className={cell}><input name={`name.${c.id}`} defaultValue={c.name} required maxLength={60} aria-label="English name" className={inp} /></td>{other.map((l) => <td key={l.code} className={cell}><input name={`n.${c.id}.${l.code}`} defaultValue={c.names[l.code] ?? ""} maxLength={100} dir={l.dir} placeholder={c.name} aria-label={`${c.name}: ${l.name}`} className={inp} /></td>)}
            <td className={cell}><input name={`lat.${c.id}`} type="number" step="any" min={-90} max={90} defaultValue={c.lat ?? ""} aria-label={`${c.name}: latitude`} className={`${inp} !min-w-24 w-24`} /></td><td className={cell}><input name={`lng.${c.id}`} type="number" step="any" min={-180} max={180} defaultValue={c.lng ?? ""} aria-label={`${c.name}: longitude`} className={`${inp} !min-w-24 w-24`} /></td>
            <td className={cell}><a className="underline inline-block mt-2" href={`/admin/places?city=${c.id}`} aria-label={`Areas of ${c.name}`}>{count.get(c.id) ?? 0}</a></td>{su && <td className={cell}>{c.name === from ? <span className="text-body-sm inline-block mt-2" title="You ship from this city">Ships from here</span> : <input type="checkbox" name={`del.${c.id}`} aria-label={`Remove ${c.name} and its areas`} className="w-5 h-5 mt-2" />}</td>}</tr>)}
        </tbody></table></div>}
        {list.length > 0 && <button className="btn self-end">Save cities</button>}</form>
      <form action={addCity} className="card p-5 flex flex-col gap-3"><input type="hidden" name="country" value={land.code} /><h2 className="font-headline text-headline-sm">Add a city</h2>
        <div className="grid sm:grid-cols-2 gap-3">{langs.map((l) => <label key={l.code} className="lbl">Name: {L(l.code)}{l.code === "en" ? " (saved on orders)" : ""}<input name={`n.${l.code}`} required={l.code === "en"} maxLength={60} dir={l.dir} className="field mt-1" /></label>)}
          <label className="lbl">Latitude<input name="lat" type="number" step="any" min={-90} max={90} className="field mt-1" /></label><label className="lbl">Longitude<input name="lng" type="number" step="any" min={-180} max={180} className="field mt-1" /></label></div>
        <button className="btn self-end">Add city</button></form></>;
  }

  const q = (one(sp.q) ?? "").trim().toLowerCase(); const cities = new Map<string, number>(); for (const c of allCities()) cities.set(c.country, (cities.get(c.country) ?? 0) + 1);
  const list = allCountries().map((c) => ({ ...c, en: countryName(c, "en") })).filter((c) => !q || c.en.toLowerCase().includes(q) || c.code.toLowerCase() === q || c.dial.startsWith(q.replace(/\D/g, "") || "x") || Object.values(c.names).some((n) => n.toLowerCase().includes(q)))
    .sort((a, b) => b.ship - a.ship || a.en.localeCompare(b.en));
  const on = allCountries().filter((c) => c.phone).length;
  return <>{head}<Note sp={sp} />
    <form className="flex flex-wrap gap-3 items-end mb-4"><label className="lbl">Find a country<input name="q" defaultValue={one(sp.q) ?? ""} placeholder="Name, code or +calling code" className="field mt-1" /></label><button className="btn2">Find</button>{q && <a className="underline" href="/admin/places">Show all</a>}</form>
    <form action={saveCountries} className="card p-5 flex flex-col gap-4 mb-6"><input type="hidden" name="q" value={one(sp.q) ?? ""} />
      <p className="text-body-sm">{on} of {allCountries().length} countries are in the phone list. Pakistan is chosen first at checkout. Click a country to change its names, calling code, cities and areas.</p>
      <div className="overflow-x-auto"><table className="w-full text-start"><thead><tr><th className="text-start">Country</th><th className="text-start">Calling code</th><th className="text-start">In phone list</th><th className="text-start">Deliver here</th><th className="text-start">Cities</th></tr></thead><tbody>
        {list.map((c) => <tr key={c.code} className="border-t border-light-outline-variant"><td className="py-1"><input type="hidden" name="codes" value={c.code} /><a className="underline" href={`/admin/places?country=${c.code}`}>{flag(c.code)} {c.en}</a> <span className="text-body-sm text-light-on-surface-variant">{c.code}</span></td><td dir="ltr" className="text-start">+{c.dial}</td>
          <td><input type="checkbox" name={`phone.${c.code}`} defaultChecked={!!c.phone} aria-label={`${c.en}: in phone list`} className="w-5 h-5 accent-light-primary" /></td><td><input type="checkbox" name={`ship.${c.code}`} defaultChecked={!!c.ship} aria-label={`${c.en}: deliver here`} className="w-5 h-5 accent-light-primary" /></td><td>{cities.get(c.code) ?? 0}</td></tr>)}
      </tbody></table></div>{!list.length && <p>No country found.</p>}
      <button className="btn self-end">Save</button></form>
    <form action={addCountry} className="card p-5 flex flex-col gap-3"><h2 className="font-headline text-headline-sm">Add a country</h2><p className="text-body-sm">Every country is already in the list, so this is only for a place that is missing. Empty names are filled in with the usual name in that language.</p>
      <div className="grid sm:grid-cols-2 gap-3"><label className="lbl">2-letter code, like AE<input name="code" required maxLength={2} pattern="[A-Za-z]{2}" className="field mt-1 uppercase" dir="ltr" /></label><label className="lbl">Calling code (digits only)<input name="dial" required inputMode="numeric" pattern="[0-9]{1,7}" className="field mt-1" dir="ltr" /></label>
        {langs.map((l) => <label key={l.code} className="lbl">Name: {L(l.code)}<input name={`n.${l.code}`} maxLength={100} dir={l.dir} className="field mt-1" /></label>)}</div>
      <button className="btn self-end">Add country</button></form></>;
}
