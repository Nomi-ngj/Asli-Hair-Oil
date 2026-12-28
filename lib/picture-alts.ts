import type { Database } from "better-sqlite3";
import { ITEM_TYPES } from "./schema";
// Descriptions of pictures that were uploaded while editing an item ("Ingredient: Tez Pat"). Those had a description in the
// default language only. Every other language gets the item's own name in that language. Texts that exist are never replaced.
export function fillPictureAlts(db: Database) {
  const langs = db.prepare("select code,is_default d from languages").all() as { code: string; d: number }[], def = langs.find((l) => l.d)?.code; if (!def) return;
  const get = db.prepare("select value from texts where key=? and lang=?").pluck(), put = db.prepare("insert into texts(key,lang,value) values(?,?,?) on conflict(key,lang) do update set value=excluded.value where texts.value=''");
  const empty = (key: string) => langs.filter((l) => l.code !== def && !get.get(key, l.code)).map((l) => l.code);
  const pics = (db.prepare("select id,label from media").all() as { id: number; label: string }[]).map((m) => ({ ...m, need: empty(`media.${m.id}.alt`) })).filter((m) => m.need.length); if (!pics.length) return;
  const all = (db.prepare("select id,type,data from items").all() as { id: number; type: string; data: string }[]).filter((i) => ITEM_TYPES[i.type]?.fields.some((f) => f.name === ITEM_TYPES[i.type].title && f.i18n)).map((i) => ({ ...i, d: JSON.parse(i.data) as Record<string, any>, key: `item.${i.id}.${ITEM_TYPES[i.type].title}` }));
  for (const m of pics) {
    const said = (get.get(`media.${m.id}.alt`, def) as string | undefined) || m.label;
    const it = all.find((i) => i.d.image === m.id || i.d.homeImage === m.id || i.d.images?.includes?.(m.id)) ?? all.find((i) => said === `${ITEM_TYPES[i.type].label}: ${get.get(i.key, def)}`);
    if (it) for (const l of m.need) { const v = get.get(it.key, l) as string | undefined; if (v) put.run(`media.${m.id}.alt`, l, v); }
  }
}
