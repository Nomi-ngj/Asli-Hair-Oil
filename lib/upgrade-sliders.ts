import type { Database } from "better-sqlite3";
// The one free delivery slider became a list of sliders. This turns its three texts into three sliders, in every language,
// with the colours chosen before, and removes the old texts and settings. Only the order amount one
// starts as shown, as the shop asked; the others wait in the list, hidden. Runs once, after upgradeSlider.
const OLD: [string, string][] = [["amount", "FREE Delivery on Orders of {amount} or more!"], ["bottles", "FREE Delivery on {n} or more bottles!"], ["every", "FREE Delivery on every order!"]];
export function upgradeSliders(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.sliders'").get()) return;
  const set = (k: string) => (db.prepare("select value from settings where key=?").pluck().get(`page.slider.${k}`) as string | undefined) ?? "";
  const put = db.prepare("insert or replace into texts(key,lang,value) values(?,?,?)");
  OLD.forEach(([rule, en], sort) => {
    const rows = db.prepare("select lang,value from texts where key=?").all(`page.slider.${rule}`) as { lang: string; value: string }[];
    const id = Number(db.prepare("insert into items(type,sort,published,data) values('slider',?,?,?)").run(sort, rule === "amount" ? 1 : 0, JSON.stringify({ rule, back: set("back"), ink: set("ink") })).lastInsertRowid);
    put.run(`item.${id}.text`, "en", en); for (const r of rows) if (r.value) put.run(`item.${id}.text`, r.lang, r.value);
  });
  db.prepare("delete from texts where key like 'page.slider.%'").run(); db.prepare("delete from settings where key like 'page.slider.%'").run();
  db.prepare("insert or replace into settings(key,value) values('seeded.sliders','1')").run();
}
