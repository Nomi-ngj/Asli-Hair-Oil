import type { Database } from "better-sqlite3";
// Product types (Hair oil, Shampoo...) become a list in admin (Product types) that products choose from, like Product sizes.
// One entry for every type the code had, named in every language the site has from the old shop filter words
// (Buttons, menus and messages), and each product points to its entry. Runs once.
const OLD: [string, string, string][] = [ // old key, filter word key, English name
  ["oil", "grpOil", "Hair oils"], ["shampoo", "grpShampoo", "Shampoos"], ["conditioner", "grpConditioner", "Conditioners"], ["serum", "grpSerum", "Serums"],
  ["mask", "grpMask", "Hair masks"], ["scalp", "grpScalp", "Scalp care"], ["care", "grpCare", "Leave-in and styling"],
];
export function upgradeTypes(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.ptypes'").get()) return;
  const langs = (db.prepare("select code from languages").all() as { code: string }[]).map((l) => l.code); if (!langs.includes("en")) langs.push("en");
  const word = db.prepare("select value from texts where key=? and lang=?").pluck(); const put = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)");
  const products = (db.prepare("select id,data from items where type='product'").all() as { id: number; data: string }[]).map((r) => ({ id: r.id, d: JSON.parse(r.data) as Record<string, unknown> }));
  const ids = new Map<string, number>();
  OLD.forEach(([key, k, en], sort) => {
    const id = Number(db.prepare("insert into items(type,sort,data) values('ptype',?,?)").run(sort, JSON.stringify({ slug: key })).lastInsertRowid); ids.set(key, id);
    for (const code of langs) { const v = (word.get(`page.ui.${k}`, code) as string | undefined) || (code === "en" ? en : ""); if (v) put.run(`item.${id}.name`, code, v); }
  });
  for (const p of products) { const g = typeof p.d.group === "number" ? p.d.group : ids.get(String(p.d.group ?? "")) ?? ids.get("oil")!; db.prepare("update items set data=? where id=?").run(JSON.stringify({ ...p.d, group: g }), p.id); }
  db.prepare("insert or replace into settings(key,value) values('seeded.ptypes','1')").run();
}
