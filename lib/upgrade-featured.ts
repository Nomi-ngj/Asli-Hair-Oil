import type { Database } from "better-sqlite3";
// Texts for the featured products slider on the home page (shown when more than one product is featured), in every
// language the site already has (English comes from lib/schema.ts). Runs once; texts are never replaced if they already exist.
export const FEATURED_TEXTS: Record<string, Record<string, string>> = {
  ur: { "page.home.featuredKicker": "آپ کے لیے منتخب", "page.home.featuredTitle": "نمایاں پروڈکٹس", "page.ui.slidePrev": "پچھلی پروڈکٹ", "page.ui.slideNext": "اگلی پروڈکٹ" },
  ar: { "page.home.featuredKicker": "مختارة لك", "page.home.featuredTitle": "منتجات مميزة", "page.ui.slidePrev": "المنتج السابق", "page.ui.slideNext": "المنتج التالي" },
  es: { "page.home.featuredKicker": "Seleccionados para ti", "page.home.featuredTitle": "Productos destacados", "page.ui.slidePrev": "Producto anterior", "page.ui.slideNext": "Producto siguiente" },
};
export function upgradeFeatured(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.featured'").get()) return;
  const put = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)");
  for (const { code } of db.prepare("select code from languages").all() as { code: string }[]) for (const [k, v] of Object.entries(FEATURED_TEXTS[code] ?? {})) put.run(k, code, v);
  db.prepare("insert or replace into settings(key,value) values('seeded.featured','1')").run();
}
