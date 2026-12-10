"use server";
import { redirect } from "next/navigation"; import { revalidatePath } from "next/cache";
import { db } from "@/lib/db"; import { isSuper, requireAdmin } from "@/lib/auth"; import { languages, settings } from "@/lib/content"; import { ship } from "@/lib/shipping"; import { countryIn } from "@/lib/places-data";
// Countries and places in admin: calling codes, where you deliver, and the cities and areas of each country, in every language.
const str = (f: FormData, k: string, max = 100) => { const v = f.get(k); return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : ""; };
const done = (url: string, msg = "Saved", bad = false): never => { revalidatePath("/", "layout"); redirect(`${url}${url.includes("?") ? "&" : "?"}${bad ? "error" : "ok"}=${encodeURIComponent(msg)}`); };
const BAD_NAME = /^__other$/i;
// names in each language other than English (English is the name saved on orders), from fields <prefix><lang>
const others = (f: FormData, prefix: string) => { const out: Record<string, string> = {}; for (const l of languages()) if (l.code !== "en") { const v = str(f, prefix + l.code); if (v) out[l.code] = v; } return out; };
const coord = (v: string, max: number) => { if (!v) return null; const n = Number(v); return Number.isFinite(n) && Math.abs(n) <= max ? n : undefined; };
const shipFrom = () => ship().from;
function setFrom(name: string) { const s = settings().shipping; if (!s) return; try { const j = JSON.parse(s); j.from = name; db().prepare("insert or replace into settings values('shipping',?)").run(JSON.stringify(j)); } catch {} }

export async function saveCountries(f: FormData) {
  await requireAdmin(); const back = `/admin/places${str(f, "q") ? `?q=${encodeURIComponent(str(f, "q"))}` : ""}`; const codes = f.getAll("codes").map(String).filter((c) => /^[A-Z]{2,3}$/.test(c));
  const d = db(); d.transaction(() => { const up = d.prepare("update countries set phone=?, ship=? where code=?"); for (const c of codes) up.run(f.get(`phone.${c}`) === "on" ? 1 : 0, f.get(`ship.${c}`) === "on" ? 1 : 0, c); })();
  const n = d.prepare("select sum(phone) p, sum(ship) s from countries").get() as { p: number; s: number };
  if (!n.s || !n.p) { d.prepare("update countries set phone=1, ship=1 where code='PK'").run(); done(back, "Keep at least one country in the phone list and one you deliver to. Pakistan was turned back on.", true); }
  done(back);
}
export async function saveCountry(f: FormData) {
  await requireAdmin(); const code = str(f, "code", 3), back = `/admin/places?country=${code}`; const dial = str(f, "dial", 10).replace(/\D/g, "");
  const row = db().prepare("select names from countries where code=?").get(code) as { names: string } | undefined; if (!row) done("/admin/places", "That country no longer exists.", true);
  if (!/^[1-9]\d{0,6}$/.test(dial)) done(back, "Enter the calling code as digits only, like 92 or 971.", true);
  const en = str(f, "n.en") || countryIn(code, "en") || code; const names = { en, ...others(f, "n.") };
  db().prepare("update countries set dial=?, phone=?, ship=?, names=? where code=?").run(dial, f.get("phone") === "on" ? 1 : 0, f.get("ship") === "on" ? 1 : 0, JSON.stringify(names), code);
  if (!(db().prepare("select 1 from countries where ship=1").get())) { db().prepare("update countries set ship=1 where code=?").run(code); done(back, "This is the only country you deliver to, so it stays on.", true); }
  done(back);
}
export async function addCountry(f: FormData) {
  await requireAdmin(); const code = str(f, "code", 3).toUpperCase(), dial = str(f, "dial", 10).replace(/\D/g, ""), back = "/admin/places";
  if (!/^[A-Z]{2}$/.test(code)) done(back, "Enter the 2-letter country code, like PK or AE.", true); if (!/^[1-9]\d{0,6}$/.test(dial)) done(back, "Enter the calling code as digits only, like 92 or 971.", true);
  if (db().prepare("select 1 from countries where code=?").get(code)) done(`/admin/places?country=${code}`, "That country is already in the list.", true);
  const names: Record<string, string> = {}; for (const l of languages()) { const v = str(f, `n.${l.code}`) || countryIn(code, l.code); if (v) names[l.code] = v; } if (!names.en) done(back, "Enter the English name.", true);
  db().prepare("insert into countries(code,dial,phone,ship,names) values(?,?,1,0,?)").run(code, dial, JSON.stringify(names)); done(`/admin/places?country=${code}`, `${names.en} added`);
}
export async function saveCities(f: FormData) {
  await requireAdmin(); const mayDelete = await isSuper(); const country = str(f, "country", 3), back = `/admin/places?country=${country}`; const d = db(); const from = shipFrom(); let msg = "Saved";
  const rows = d.prepare("select id,name from cities where country=?").all(country) as { id: number; name: string }[]; const taken = new Map(rows.map((r) => [r.name.toLowerCase(), r.id]));
  d.transaction(() => { for (const r of rows) { if (!f.has(`name.${r.id}`)) continue;
    if (f.get(`del.${r.id}`) === "on" && !mayDelete) msg = "Only a super admin can remove cities. Your other changes were saved.";
    else if (f.get(`del.${r.id}`) === "on") { if (r.name === from) { msg = `${r.name} is the city you ship from, so it was kept. Choose another one under Shipping first.`; continue; } d.prepare("delete from areas where city=?").run(r.id); d.prepare("delete from cities where id=?").run(r.id); continue; }
    let name = str(f, `name.${r.id}`, 60); if (!name || BAD_NAME.test(name) || (taken.get(name.toLowerCase()) ?? r.id) !== r.id) name = r.name;
    const lat = coord(str(f, `lat.${r.id}`, 20), 90), lng = coord(str(f, `lng.${r.id}`, 20), 180);
    d.prepare("update cities set name=?, lat=?, lng=?, names=? where id=?").run(name, lat === undefined ? null : lat, lng === undefined ? null : lng, JSON.stringify({ en: name, ...others(f, `n.${r.id}.`) }), r.id);
    if (name !== r.name) { taken.delete(r.name.toLowerCase()); taken.set(name.toLowerCase(), r.id); if (r.name === from) setFrom(name); }
  } })();
  done(back, msg, msg !== "Saved");
}
export async function addCity(f: FormData) {
  await requireAdmin(); const country = str(f, "country", 3), back = `/admin/places?country=${country}`; const name = str(f, "n.en", 60);
  if (!db().prepare("select 1 from countries where code=?").get(country)) done("/admin/places", "Choose a country first.", true);
  if (!name || BAD_NAME.test(name)) done(back, "Enter the city's English name.", true); const lat = coord(str(f, "lat", 20), 90), lng = coord(str(f, "lng", 20), 180);
  if (lat === undefined || lng === undefined || (lat === null) !== (lng === null)) done(back, "Enter both numbers of the location, or neither.", true);
  if (db().prepare("select 1 from cities where country=? and lower(name)=lower(?)").get(country, name)) done(back, "That city is already in the list.", true);
  db().prepare("insert into cities(country,name,lat,lng,names) values(?,?,?,?,?)").run(country, name, lat, lng, JSON.stringify({ en: name, ...others(f, "n.") })); done(back, `${name} added`);
}
export async function saveAreas(f: FormData) {
  await requireAdmin(); const mayDelete = await isSuper(); const city = Number(str(f, "city", 12)), back = `/admin/places?city=${city}`; const d = db();
  if (!d.prepare("select 1 from cities where id=?").get(city)) done("/admin/places", "That city no longer exists.", true);
  const rows = d.prepare("select id,name from areas where city=?").all(city) as { id: number; name: string }[]; const taken = new Map(rows.map((r) => [r.name.toLowerCase(), r.id]));
  const langs = languages().map((l) => l.code).filter((c) => c !== "en"); let added = 0, refused = false;
  d.transaction(() => {
    for (const r of rows) { if (!f.has(`name.${r.id}`)) continue;
      if (f.get(`del.${r.id}`) === "on" && !mayDelete) refused = true;
      else if (f.get(`del.${r.id}`) === "on") { d.prepare("delete from areas where id=?").run(r.id); taken.delete(r.name.toLowerCase()); continue; }
      let name = str(f, `name.${r.id}`); if (!name || BAD_NAME.test(name) || (taken.get(name.toLowerCase()) ?? r.id) !== r.id) name = r.name;
      d.prepare("update areas set name=?, names=? where id=?").run(name, JSON.stringify({ en: name, ...others(f, `n.${r.id}.`) }), r.id); if (name !== r.name) { taken.delete(r.name.toLowerCase()); taken.set(name.toLowerCase(), r.id); }
    }
    // new areas, one per line: the English name, then the other languages after |, in the order shown on the page
    const put = d.prepare("insert into areas(city,name,names) values(?,?,?)");
    for (const line of String(f.get("add") ?? "").split(/\r?\n/).slice(0, 2000)) { const [en, ...rest] = line.split("|").map((x) => x.replace(/\s+/g, " ").trim().slice(0, 100)); if (!en || BAD_NAME.test(en) || taken.has(en.toLowerCase())) continue;
      const names: Record<string, string> = { en }; langs.forEach((l, i) => { if (rest[i]) names[l] = rest[i]; }); put.run(city, en, JSON.stringify(names)); taken.set(en.toLowerCase(), -1); added++; }
  })();
  if (refused) done(back, "Only a super admin can remove areas. Your other changes were saved.", true);
  done(back, added ? `Saved, ${added} added` : "Saved");
}
