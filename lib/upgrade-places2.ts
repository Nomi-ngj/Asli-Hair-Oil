import type { Database } from "better-sqlite3";
import UR from "./places-ur.json"; import UAE from "./uae.json"; import { countryIn, toArabic } from "./places-data";
// 1. Names for every language the site has, also languages added later: whenever the list of languages changes, any
//    missing country, city and area name is filled in (countries from the built-in list; Pakistani places from the
//    Urdu spelling for Urdu, Arabic and Persian; the local name for languages written in Latin letters).
// 2. The United Arab Emirates: its cities and areas, once, with delivery there turned on.
// 3. The checkout texts for phone codes and countries in Dutch and Persian.
const ur = UR as Record<string, string>;
const LATIN: Record<string, Record<string, string>> = {
  es: { "Old City": "Ciudad antigua", "Walled City": "Ciudad amurallada", "Baba and Bhit Islands": "Islas Baba y Bhit", "Mirpur (AJK)": "Mirpur (Cachemira Azad)", "Industrial Area": "Zona industrial", "University City": "Ciudad Universitaria", "Old Town": "Casco antiguo", "Al Ain Central District": "Centro de Al Ain", Dubai: "Dubái", "Abu Dhabi": "Abu Dabi", Ajman: "Ajmán", "Umm Al Quwain": "Umm al-Qaywayn", "Ras Al Khaimah": "Ras al-Jaima", Fujairah: "Fuyaira" },
  nl: { "Old City": "Oude stad", "Walled City": "Ommuurde stad", "Baba and Bhit Islands": "Eilanden Baba en Bhit", "Mirpur (AJK)": "Mirpur (Azad Kasjmir)", "Industrial Area": "Industriegebied", "University City": "Universiteitsstad", "Old Town": "Oude stad", "Al Ain Central District": "Centrum van Al Ain" },
};
const map = (s: string, m: Record<string, string>) => [...s].map((c) => m[c] ?? c).join("").replace(/\s+/g, " ").trim();
const UR_FA: Record<string, string> = { "ٹ": "ت", "ڈ": "د", "ڑ": "ر", "ں": "ن", "ے": "ی", "ہ": "ه", "ۂ": "ه", "ھ": "", "ۓ": "ئ" };
const AR_UR: Record<string, string> = { "ي": "ی", "ى": "ی", "ك": "ک", "ة": "ہ", "ه": "ہ", "أ": "ا", "إ": "ا" };
const AR_FA: Record<string, string> = { "ي": "ی", "ى": "ی", "ك": "ک", "ة": "ه", "أ": "ا", "إ": "ا" };
const RTL_SCRIPT = new Set(["ur", "ar", "fa", "ps", "sd"]);
// a name in one language, from the English name and (when known) the Urdu or Arabic spelling
function nameIn(lang: string, en: string, from: { ur?: string; ar?: string }) {
  if (lang === "en") return en;
  if (lang === "ur") return from.ur ?? (from.ar ? map(from.ar, AR_UR) : "");
  if (lang === "ar") return from.ar ?? (from.ur ? toArabic(from.ur) : "");
  if (lang === "fa") return from.ar ? map(from.ar, AR_FA) : from.ur ? map(from.ur, UR_FA) : "";
  if (RTL_SCRIPT.has(lang)) return "";
  return LATIN[lang]?.[en] ?? en; // languages in Latin letters keep the local name
}
export const PLACE_TEXTS2: Record<string, Record<string, string>> = {
  nl: { "page.ui.phoneNo": "Telefoonnummer", "page.ui.dialCode": "Landcode", "page.ui.dialSearch": "Zoek een land of code", "page.ui.dialNone": "Geen land gevonden", "page.ui.phoneLocal": "Mobiel nummer", "page.ui.phoneWrong": "Vul een geldig mobiel nummer in voor de gekozen landcode.", "page.ui.countryPick": "Kies je land" },
  fa: { "page.ui.phoneNo": "شماره تماس", "page.ui.dialCode": "کد کشور", "page.ui.dialSearch": "جستجوی کشور یا کد", "page.ui.dialNone": "کشوری پیدا نشد", "page.ui.phoneLocal": "شماره موبایل", "page.ui.phoneWrong": "یک شماره موبایل درست برای کد کشوری که انتخاب کردید وارد کنید.", "page.ui.countryPick": "کشور خود را انتخاب کنید" },
};
type Uae = [string, string, string, string, number, number, [string, string][]];
export function upgradePlaces2(db: Database) {
  const langs = [...new Set(["en", ...(db.prepare("select code from languages").all() as { code: string }[]).map((l) => l.code)])].sort();
  const uaeUr = new Map<string, { ur?: string; ar?: string; fa?: string }>(); // UAE: Arabic names, and Urdu and Persian city names written out
  for (const [en, ar, u, fa, , , areas] of UAE as unknown as Uae[]) { uaeUr.set(`c:${en}`, { ar, ur: u, fa }); for (const [a, aar] of areas) uaeUr.set(`a:${a}`, { ar: aar }); }
  if (!db.prepare("select 1 from settings where key='seeded.uae'").get()) {
    const putC = db.prepare("insert or ignore into cities(country,name,lat,lng,names) values('AE',?,?,?,?)"), putA = db.prepare("insert or ignore into areas(city,name,names) values(?,?,?)");
    for (const [en, ar, u, fa, lat, lng, areas] of UAE as unknown as Uae[]) {
      const names: Record<string, string> = {}; for (const l of langs) { const v = l === "fa" ? fa : nameIn(l, en, { ar, ur: u }); if (v) names[l] = v; }
      putC.run(en, lat, lng, JSON.stringify(names)); const id = db.prepare("select id from cities where country='AE' and name=?").pluck().get(en) as number;
      for (const [a, aar] of areas) { const n: Record<string, string> = {}; for (const l of langs) { const v = nameIn(l, a, { ar: aar }); if (v) n[l] = v; } putA.run(id, a, JSON.stringify(n)); }
    }
    db.prepare("update countries set ship=1, phone=1 where code='AE'").run();
    db.prepare("insert into settings values('seeded.uae','1')").run();
  }
  const key = langs.join(","); if (db.prepare("select value from settings where key='places.langs'").pluck().get() === key) return;
  const fill = (table: string, kind: "country" | "city" | "area") => {
    const up = db.prepare(`update ${table} set names=? where ${kind === "country" ? "code" : "id"}=?`);
    const rows = db.prepare(`select * from ${table}`).all() as { code?: string; id?: number; name?: string; country?: string; names: string }[];
    for (const r of rows) { const names = JSON.parse(r.names || "{}") as Record<string, string>; let changed = false;
      for (const l of langs) { if (names[l]) continue; let v = "";
        if (kind === "country") v = countryIn(r.code!, l);
        else { const known = r.country === "AE" || kind === "area" ? uaeUr.get(`${kind === "city" ? "c" : "a"}:${r.name}`) : undefined; v = l === "fa" && known?.fa ? known.fa : nameIn(l, r.name!, known ?? { ur: names.ur ?? ur[r.name!] }); }
        if (v) { names[l] = v; changed = true; } }
      if (changed) up.run(JSON.stringify(names), kind === "country" ? r.code : r.id); }
  };
  fill("countries", "country"); fill("cities", "city"); fill("areas", "area");
  const text = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)"); for (const l of langs) for (const [k, v] of Object.entries(PLACE_TEXTS2[l] ?? {})) text.run(k, l, v);
  db.prepare("insert or replace into settings values('places.langs',?)").run(key);
}
