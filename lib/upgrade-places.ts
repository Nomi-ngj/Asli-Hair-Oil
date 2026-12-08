import type { Database } from "better-sqlite3";
import { AREAS, CITIES } from "./cities"; import { AR_CITIES, DIAL, ES_NAMES, countryIn, toArabic } from "./places-data"; import UR from "./places-ur.json";
// Countries (calling codes for phone numbers, and where you deliver), and the cities and areas of each country, in the
// database so they can be managed in admin. Names are kept in every language. Runs on every start (tables), and once (data).
// cities and areas keep their English name in "name": that is what is saved on orders and used for delivery fees.
export const PLACE_TEXTS: Record<string, Record<string, string>> = {
  ur: { "page.ui.phoneNo": "رابطہ نمبر", "page.ui.dialCode": "ملک کا کوڈ", "page.ui.dialSearch": "ملک یا کوڈ تلاش کریں", "page.ui.dialNone": "کوئی ملک نہیں ملا", "page.ui.phoneLocal": "موبائل نمبر", "page.ui.phoneWrong": "منتخب کیے گئے ملک کے کوڈ کے مطابق درست موبائل نمبر لکھیں۔", "page.ui.countryPick": "اپنا ملک منتخب کریں" },
  ar: { "page.ui.phoneNo": "رقم الاتصال", "page.ui.dialCode": "رمز الدولة", "page.ui.dialSearch": "ابحث عن دولة أو رمز", "page.ui.dialNone": "لم يتم العثور على أي دولة", "page.ui.phoneLocal": "رقم الجوال", "page.ui.phoneWrong": "أدخل رقم جوال صحيحًا لرمز الدولة الذي اخترته.", "page.ui.countryPick": "اختر دولتك" },
  es: { "page.ui.phoneNo": "Número de contacto", "page.ui.dialCode": "Prefijo del país", "page.ui.dialSearch": "Busca un país o prefijo", "page.ui.dialNone": "No se encontró ningún país", "page.ui.phoneLocal": "Número de móvil", "page.ui.phoneWrong": "Introduce un número de móvil correcto para el prefijo que elegiste.", "page.ui.countryPick": "Elige tu país" },
};
const ur = UR as Record<string, string>;
// A Pakistani place name in each language: Urdu from the list, Arabic made from the Urdu, Spanish and English as written.
export function placeNames(en: string, langs: string[], arabic?: string) {
  const out: Record<string, string> = {};
  for (const l of langs) { const v = l === "en" ? en : l === "ur" ? ur[en] : l === "ar" ? arabic ?? (ur[en] && toArabic(ur[en])) : l === "es" ? ES_NAMES[en] ?? en : ""; if (v) out[l] = v; }
  return out;
}
export function upgradePlaces(db: Database) {
  db.exec(`
  create table if not exists countries(code text primary key, dial text not null, phone integer not null default 1, ship integer not null default 0, names text not null default '{}');
  create table if not exists cities(id integer primary key autoincrement, country text not null, name text not null, lat real, lng real, names text not null default '{}', unique(country, name));
  create table if not exists areas(id integer primary key autoincrement, city integer not null, name text not null, names text not null default '{}', unique(city, name));
  create index if not exists areas_city on areas(city);`);
  if (db.prepare("select 1 from settings where key='seeded.places'").get()) return;
  const langs = [...new Set(["en", ...(db.prepare("select code from languages").all() as { code: string }[]).map((l) => l.code)])];
  const putC = db.prepare("insert or ignore into countries(code,dial,phone,ship,names) values(?,?,1,?,?)");
  for (const [cc, dial] of DIAL) { const names: Record<string, string> = {}; for (const l of langs) { const n = countryIn(cc, l); if (n) names[l] = n; } putC.run(cc, dial, cc === "PK" ? 1 : 0, JSON.stringify(names)); }
  // the cities and areas the shop already had (changed in admin, or the starting lists), all in Pakistan
  const get = (k: string) => { try { const v = db.prepare("select value from settings where key=?").pluck().get(k) as string | undefined; return v ? JSON.parse(v) : null; } catch { return null; } };
  const cities: { name: string; lat: number; lng: number }[] = get("cities") ?? CITIES.map(([name, lat, lng]) => ({ name, lat, lng }));
  const areas: Record<string, string[]> = { ...AREAS, ...(get("areas") ?? {}) };
  const putCity = db.prepare("insert or ignore into cities(country,name,lat,lng,names) values('PK',?,?,?,?)"), putArea = db.prepare("insert or ignore into areas(city,name,names) values(?,?,?)");
  for (const c of cities) {
    putCity.run(c.name, c.lat, c.lng, JSON.stringify(placeNames(c.name, langs, AR_CITIES[c.name])));
    const id = db.prepare("select id from cities where country='PK' and name=?").pluck().get(c.name) as number;
    for (const a of areas[c.name] ?? []) putArea.run(id, a, JSON.stringify(placeNames(a, langs)));
  }
  const text = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)");
  for (const l of langs) for (const [k, v] of Object.entries(PLACE_TEXTS[l] ?? {})) text.run(k, l, v);
  db.prepare("insert into settings values('seeded.places','1')").run();
}
