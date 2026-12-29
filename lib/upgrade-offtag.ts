import type { Database } from "better-sqlite3";
// The discount tag's words ("10% OFF" on bundle packs), in every language the site already has.
// Runs once; texts are never replaced if they already have a value.
export const OFF_TEXTS: Record<string, string> = { en: "{percent}% OFF", ur: "{percent}% رعایت", ar: "خصم {percent}%", es: "{percent}% DTO.", nl: "{percent}% KORTING", fa: "{percent}% تخفیف" };
export function upgradeOffTag(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.offtag'").get()) return;
  const put = db.prepare("insert into texts(key,lang,value) values('page.offtag.text',?,?) on conflict(key,lang) do update set value=excluded.value where texts.value=''");
  for (const { code } of db.prepare("select code from languages").all() as { code: string }[]) if (OFF_TEXTS[code]) put.run(code, OFF_TEXTS[code]);
  db.prepare("insert or replace into settings(key,value) values('seeded.offtag','1')").run();
}
