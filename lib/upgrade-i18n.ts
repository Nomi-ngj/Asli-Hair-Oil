import type { Database } from "better-sqlite3";
import { VIDEO_TEXTS } from "./upgrade";
// Fills translations that were missing in every language the site has (English comes from lib/schema.ts):
// the review platform and type words (Instagram, Voice note...), which some databases never received,
// and the texts that used to be written in English in the code (breadcrumb label, language preview line).
// Runs once; a text that already has a value is never replaced.
export const I18N_TEXTS: Record<string, Record<string, string>> = {
  ur: { "page.ui.breadcrumb": "صفحے کا راستہ", "page.ui.previewLang": "پیش نظارہ: یہ زبان ابھی وزیٹرز کو نظر نہیں آتی۔" },
  ar: { "page.ui.breadcrumb": "مسار التنقل", "page.ui.previewLang": "معاينة: هذه اللغة غير ظاهرة للزوار بعد." },
  es: { "page.ui.breadcrumb": "Ruta de navegación", "page.ui.previewLang": "Vista previa: los visitantes aún no pueden ver este idioma." },
};
export function upgradeI18n(db: Database, urdu: Record<string, string>) {
  if (db.prepare("select 1 from settings where key='seeded.i18nfill'").get()) return;
  const review = (r: Record<string, string>) => Object.fromEntries(Object.entries(r).filter(([k]) => /^page\.ui\.(pf|ty)\w+$/.test(k)));
  const all: Record<string, Record<string, string>> = {};
  for (const [code, r] of Object.entries({ ...VIDEO_TEXTS, ur: urdu })) all[code] = { ...review(r), ...I18N_TEXTS[code] };
  const put = db.prepare("insert into texts(key,lang,value) values(?,?,?) on conflict(key,lang) do update set value=excluded.value where texts.value=''");
  for (const { code } of db.prepare("select code from languages").all() as { code: string }[]) for (const [k, v] of Object.entries(all[code] ?? {})) put.run(k, code, v);
  db.prepare("insert or replace into settings(key,value) values('seeded.i18nfill','1')").run();
}
