import type { Database } from "better-sqlite3";
// "Coming soon" products: the badge and the home page section, in every language the site already has
// (English comes from lib/schema.ts). Runs once; texts are never replaced if they already have a value.
export const SOON_TEXTS: Record<string, Record<string, string>> = {
  ur: { "page.ui.comingSoon": "جلد آ رہا ہے", "page.home.soonKicker": "جلد آ رہا ہے", "page.home.soonTitle": "نئی پروڈکٹس جلد آ رہی ہیں" },
  ar: { "page.ui.comingSoon": "قريبًا", "page.home.soonKicker": "قريبًا", "page.home.soonTitle": "منتجات جديدة في الطريق" },
  es: { "page.ui.comingSoon": "Próximamente", "page.home.soonKicker": "Próximamente", "page.home.soonTitle": "Nuevos productos en camino" },
  nl: { "page.ui.comingSoon": "Binnenkort", "page.home.soonKicker": "Binnenkort", "page.home.soonTitle": "Nieuwe producten onderweg" },
  fa: { "page.ui.comingSoon": "به‌زودی", "page.home.soonKicker": "به‌زودی", "page.home.soonTitle": "محصولات جدید در راه است" },
};
export function upgradeSoon(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.soon'").get()) return;
  const put = db.prepare("insert into texts(key,lang,value) values(?,?,?) on conflict(key,lang) do update set value=excluded.value where texts.value=''");
  for (const { code } of db.prepare("select code from languages").all() as { code: string }[]) for (const [k, v] of Object.entries(SOON_TEXTS[code] ?? {})) put.run(k, code, v);
  db.prepare("insert or replace into settings(key,value) values('seeded.soon','1')").run();
}
