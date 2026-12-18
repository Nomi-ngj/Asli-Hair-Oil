import type { Database } from "better-sqlite3";
// The shop's WhatsApp number now lives in one place (admin, Page text, WhatsApp messages). This sets it once to the
// shop's number and removes the old per-language "WhatsApp number" texts of the Contact page, which nothing reads any
// more. It never runs again, so a number changed in admin afterwards stays as it is.
export const SHOP_WHATSAPP = "+92 309 2037752";
export function upgradeWa(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.wa'").get()) return;
  db.prepare("insert or replace into settings(key,value) values('page.whatsapp.number',?)").run(SHOP_WHATSAPP);
  db.prepare("delete from texts where key='page.contact.wa'").run();
  db.prepare("insert or replace into settings(key,value) values('seeded.wa','1')").run();
}
