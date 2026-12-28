import type { Database } from "better-sqlite3"; import { fillPictureAlts } from "./picture-alts";
// Urdu for texts that were added in admin in English only. Found by their English text, so an edited one is left alone.
// Runs once; a text that already has Urdu is never replaced.
const URDU: Record<string, string> = {
  "Kitchen Classic": "ہر کچن کی پہچان",
  "The same tez pat from ammi's kitchen, now in your champi oil.": "امی کے کچن والا وہی تیز پات، اب آپ کے چمپی کے تیل میں۔",
  "Tez pat (bay leaf), a staple of every Pakistani kitchen. Slow-cooked in our oil with the other herbs to give a warm, earthy aroma and a soothing feel on the scalp during champi.": "تیز پات، ہر پاکستانی کچن کا لازمی حصہ۔ ہمارے تیل میں باقی جڑی بوٹیوں کے ساتھ دھیمی آنچ پر پکایا جاتا ہے، تاکہ چمپی کے دوران گرم، مٹی جیسی خوشبو آئے اور سر کی جلد کو سکون ملے۔",
};
export function upgradeUrduFill(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.urdufill'").get()) return;
  if (db.prepare("select 1 from languages where code='ur'").get()) {
    const put = db.prepare("insert into texts(key,lang,value) values(?,'ur',?) on conflict(key,lang) do update set value=excluded.value where texts.value=''");
    for (const r of db.prepare("select key,value from texts where lang='en' and key like 'item.%'").all() as { key: string; value: string }[]) { const v = URDU[r.value.trim().replace(/\u2019/g, "'")]; if (v) put.run(r.key, v); }
  }
  fillPictureAlts(db);
  db.prepare("insert or replace into settings(key,value) values('seeded.urdufill','1')").run();
}
