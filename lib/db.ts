import "server-only";
import Database from "better-sqlite3";
import fs from "node:fs"; import path from "node:path";
import { seed } from "./seed"; import { seedSeo } from "./seo-content"; import urdu from "./urdu.json";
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
  create table if not exists messages(id integer primary key autoincrement, created text not null default (datetime('now')), name text, email text, phone text, subject text, message text, done integer not null default 0);
  `);
  // "begin immediate" so two processes starting together cannot both seed
  db.transaction(() => { if (!db.prepare("select 1 from languages").get()) seed(db); seedSeo(db, urdu); }).immediate();
  return db;
}
const g = globalThis as unknown as { __db?: Database.Database };
export function db() { return (g.__db ??= open()); }
