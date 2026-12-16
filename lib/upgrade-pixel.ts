import type { Database } from "better-sqlite3";
// Turns on the shop's Meta Pixel once, on sites where no pixel id was filled in yet. It can be changed or cleared
// afterwards in admin, Search engines (SEO); this never runs again, so a cleared id stays cleared.
export const META_PIXEL = "1189930680655079";
export function upgradePixel(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.pixel'").get()) return;
  const row = db.prepare("select value from settings where key='analytics'").get() as { value: string } | undefined;
  let cur: Record<string, string> = {}; try { cur = JSON.parse(row?.value ?? "{}") ?? {}; } catch {}
  if (!cur.meta) db.prepare("insert or replace into settings(key,value) values('analytics',?)").run(JSON.stringify({ ga4: "", tiktok: "", ...cur, meta: META_PIXEL }));
  db.prepare("insert or replace into settings(key,value) values('seeded.pixel','1')").run();
}
