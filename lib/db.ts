import "server-only";
import Database from "better-sqlite3";
import fs from "node:fs"; import path from "node:path";
import { seed } from "./seed"; import { seedSeo } from "./seo-content"; import urdu from "./urdu.json"; import { upgradeCatalog } from "./catalog"; import { upgradePay } from "./upgrade-pay"; import { upgradeFeatured } from "./upgrade-featured"; import { upgradePlaces } from "./upgrade-places"; import { upgradePlaces2 } from "./upgrade-places2"; import { upgradeCancel } from "./upgrade-cancel"; import { upgradeI18n } from "./upgrade-i18n"; import { upgradeTypes } from "./upgrade-types"; import { upgradeSaveMe } from "./upgrade-saveme"; import { upgradeSoon } from "./upgrade-soon"; import { upgradeRefresh } from "./upgrade-refresh"; import { upgradeDesign } from "./upgrade-design"; import { upgrade, upgrade3, upgrade4, upgrade5, upgrade6, upgrade7, upgrade8, upgrade9, upgradeSizes, upgrade10, upgradeStock, upgradeStockText, upgradeCartStock } from "./upgrade";
export const DATA = process.env.DATA_DIR ? path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR) : path.join(process.cwd(), "data");
export const UPLOADS = path.join(DATA, "uploads");
export const DEFAULTS = path.join(process.cwd(), "assets", "defaults");
function open() {
  fs.mkdirSync(UPLOADS, { recursive: true });
  const db = new Database(path.join(DATA, "site.db"), { timeout: 10000 });
  db.pragma("journal_mode = WAL");
  db.exec(`
  create table if not exists admins(id integer primary key, email text unique not null, hash text not null);
  create table if not exists sessions(token text primary key, admin_id integer not null, expires integer not null);
  create table if not exists languages(code text primary key, name text not null, dir text not null, enabled integer not null, is_default integer not null, heading text, body text, sort integer not null default 0);
  create table if not exists texts(key text not null, lang text not null, value text not null, primary key(key, lang));
  create table if not exists settings(key text primary key, value text not null);
  create table if not exists items(id integer primary key autoincrement, type text not null, sort integer not null, published integer not null default 1, data text not null default '{}');
  create index if not exists items_type on items(type, sort);
  create table if not exists media(id integer primary key autoincrement, key text unique, label text not null, file text not null, default_file text, placeholder integer not null default 0, note text not null default '', rev integer not null default 1);
  create table if not exists fonts(id integer primary key autoincrement, name text unique not null, file text not null);
  create table if not exists orders(id integer primary key autoincrement, ref text unique not null, created text not null default (datetime('now')), status text not null default 'new', customer text not null, lines text not null, subtotal real, shipping real, total real, payment text not null, lang text not null);
  create table if not exists events(id integer primary key autoincrement, at text not null default (datetime('now')), vid text not null, type text not null, path text not null default '', lang text not null default '', source text not null default '', medium text not null default '', campaign text not null default '', content text not null default '', term text not null default '', click text not null default '', ref text not null default '', device text not null default '', product integer, value real, oref text not null default '');
  create index if not exists events_at on events(at);
  create table if not exists messages(id integer primary key autoincrement, created text not null default (datetime('now')), name text, email text, phone text, subject text, message text, done integer not null default 0);
  `);
  // "begin immediate" so two processes starting together cannot both seed
  db.transaction(() => { if (!db.prepare("select 1 from languages").get()) seed(db); seedSeo(db, urdu); upgrade(db, urdu); upgrade3(db, urdu); upgrade4(db, urdu); upgrade5(db); upgrade6(db, urdu); upgrade7(db); upgrade8(db, urdu); upgrade9(db, urdu); upgradeSizes(db); upgrade10(db, urdu); upgradeCatalog(db); upgradeStock(db); upgradeStockText(db); upgradeCartStock(db); upgradePay(db); upgradeFeatured(db); upgradePlaces(db); upgradePlaces2(db); upgradeCancel(db); upgradeI18n(db, urdu); upgradeTypes(db); upgradeSaveMe(db); upgradeSoon(db); upgradeRefresh(db); upgradeDesign(db); }).immediate();
  return db;
}
const g = globalThis as unknown as { __db?: Database.Database; __shop5?: boolean; __stock?: boolean; __stock2?: boolean; __stock3?: boolean; __pay?: boolean; __featured?: boolean; __places?: boolean; __places2?: boolean; __cancel?: boolean; __i18n?: boolean; __ptypes?: boolean; __saveme?: boolean; __soon?: boolean; __refresh4?: boolean; __design2?: boolean };
// upgradeCatalog, upgradeStock and upgradePay also run on a connection that was opened before they existed, so a running server picks them up
export function db() { const d = (g.__db ??= open()); if (!g.__shop5) { g.__shop5 = true; d.transaction(() => upgradeCatalog(d)).immediate(); } if (!g.__stock) { g.__stock = true; d.transaction(() => upgradeStock(d)).immediate(); } if (!g.__stock2) { g.__stock2 = true; d.transaction(() => upgradeStockText(d)).immediate(); } if (!g.__stock3) { g.__stock3 = true; d.transaction(() => upgradeCartStock(d)).immediate(); } if (!g.__pay) { g.__pay = true; d.transaction(() => upgradePay(d)).immediate(); } if (!g.__featured) { g.__featured = true; d.transaction(() => upgradeFeatured(d)).immediate(); } if (!g.__places) { g.__places = true; d.transaction(() => upgradePlaces(d)).immediate(); } if (!g.__cancel) { g.__cancel = true; d.transaction(() => upgradeCancel(d)).immediate(); } if (!g.__i18n) { g.__i18n = true; d.transaction(() => upgradeI18n(d, urdu)).immediate(); } if (!g.__ptypes) { g.__ptypes = true; d.transaction(() => upgradeTypes(d)).immediate(); } if (!g.__saveme) { g.__saveme = true; d.transaction(() => upgradeSaveMe(d)).immediate(); } if (!g.__soon) { g.__soon = true; d.transaction(() => upgradeSoon(d)).immediate(); } if (!g.__refresh4) { g.__refresh4 = true; d.transaction(() => upgradeRefresh(d)).immediate(); } if (!g.__design2) { g.__design2 = true; d.transaction(() => upgradeDesign(d)).immediate(); } if (!g.__places2) { g.__places2 = true; d.transaction(() => { upgradePlaces(d); upgradePlaces2(d); }).immediate(); } return d; }
