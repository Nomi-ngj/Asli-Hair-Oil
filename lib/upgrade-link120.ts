import type { Database } from "better-sqlite3";
// The bottle is 120ml, but its web address still said 200ml. Runs once. The old name is kept in oldSlugs, so ads that use the old link still work.
// A new shop, where the 200ml product really is 200ml, is left as it is.
const OLD = "herbal-hair-oil-200ml", NEW = "herbal-hair-oil-120ml";
export function upgradeLink120(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.link120'").get()) return;
  const rows = (db.prepare("select id,data from items where type='product'").all() as { id: number; data: string }[]).map((r) => ({ id: r.id, d: JSON.parse(r.data) as Record<string, unknown> }));
  const p = rows.find((r) => r.d.slug === OLD);
  if (p && !rows.some((r) => r.d.slug === NEW)) {
    const size = p.d.sizeId ? db.prepare("select json_extract(data,'$.amount') from items where id=? and type='size'").pluck().get(p.d.sizeId) : db.prepare("select value from texts where key=? and lang='en'").pluck().get(`item.${p.id}.size`);
    if (parseInt(String(size ?? "")) === 120) {
      const was = Array.isArray(p.d.oldSlugs) ? p.d.oldSlugs : [];
      db.prepare("update items set data=? where id=?").run(JSON.stringify({ ...p.d, slug: NEW, oldSlugs: [...new Set([...was, OLD])] }), p.id);
      db.prepare("update texts set value=replace(value,?,?) where value like ?").run(`/product/${OLD}`, `/product/${NEW}`, `%/product/${OLD}%`); // links written inside texts, in every language
    }
  }
  db.prepare("insert or replace into settings(key,value) values('seeded.link120','1')").run();
}
