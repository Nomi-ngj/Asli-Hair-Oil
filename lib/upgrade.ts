import type { Database } from "better-sqlite3";
import { STARTER_PACKS } from "./packs";
// Changes for sites that were set up before bundle packs and customer reviews. Runs once.
const NEW = /^page\.reviews\.|^page\.ui\.(choosePack|bottle1|bottles|save|perBottle|bestValue|bundleLine|packPrice|allReviews|src\w+|stars|fullSize|reviewFrom)$/;
export function upgrade(db: Database, urdu: Record<string, string>) {
  if (db.prepare("select 1 from settings where key='seeded.v2'").get()) return;
  if (db.prepare("select 1 from languages where code='ur'").get()) { const put = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)"); for (const [k, v] of Object.entries(urdu)) if (NEW.test(k)) put.run(k, "ur", v); }
  for (const r of db.prepare("select id,data from items where type='product'").all() as { id: number; data: string }[]) {
    const d = JSON.parse(r.data); if (d.slug !== "herbal-hair-oil" || "packs" in d) continue;
    db.prepare("update items set data=? where id=?").run(JSON.stringify({ ...d, price: d.price ?? 750, packs: STARTER_PACKS }), r.id);
  }
  db.prepare("insert into settings values('seeded.v2','1')").run();
}
// Order tracking: courier details, a note for the customer, and when each step happened.
const NEW3 = /^page\.track\.|^page\.ui\.trackOrder$/;
export function upgrade3(db: Database, urdu: Record<string, string>) {
  if (db.prepare("select 1 from settings where key='seeded.v3'").get()) return;
  const cols = new Set((db.prepare("pragma table_info(orders)").all() as { name: string }[]).map((c) => c.name));
  for (const [c, d] of [["courier", "''"], ["tracking", "''"], ["link", "''"], ["note", "''"], ["history", "'[]'"], ["updated", "''"]]) if (!cols.has(c)) db.exec(`alter table orders add column ${c} text not null default ${d}`);
  db.exec("update orders set status='shipped' where status='sent'; update orders set status='delivered' where status='done'; update orders set history=json_array(json_object('status','new','at',created)) where history='[]'; update orders set updated=created where updated=''");
  if (db.prepare("select 1 from languages where code='ur'").get()) { const put = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)"); for (const [k, v] of Object.entries(urdu)) if (NEW3.test(k)) put.run(k, "ur", v); }
  db.prepare("insert into settings values('seeded.v3','1')").run();
}
// WhatsApp message wording and the phone number message, in Urdu.
export function upgrade4(db: Database, urdu: Record<string, string>) {
  if (db.prepare("select 1 from settings where key='seeded.v4'").get()) return;
  if (db.prepare("select 1 from languages where code='ur'").get()) { const put = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)"); for (const [k, v] of Object.entries(urdu)) if (/^page\.whatsapp\.|^page\.ui\.phoneBad$/.test(k)) put.run(k, "ur", v); }
  db.prepare("insert into settings values('seeded.v4','1')").run();
}
// A list of changes made to an order in admin: when, which detail, the old and the new value.
export function upgrade5(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.v5'").get()) return;
  if (!(db.prepare("pragma table_info(orders)").all() as { name: string }[]).some((c) => c.name === "changes")) db.exec("alter table orders add column changes text not null default '[]'");
  db.prepare("insert into settings values('seeded.v5','1')").run();
}
// Delivery and trust lines near Add to Cart, the checkout form message and the 404 text, in Urdu.
export function upgrade6(db: Database, urdu: Record<string, string>) {
  if (db.prepare("select 1 from settings where key='seeded.v6'").get()) return;
  if (db.prepare("select 1 from languages where code='ur'").get()) { const put = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)"); for (const [k, v] of Object.entries(urdu)) if (/^page\.ui\.(fixFields|trust[123]|ship(Free|FreeOver|Flat|Range)|nfText)$/.test(k)) put.run(k, "ur", v); }
  db.prepare("insert into settings values('seeded.v6','1')").run();
}
// Where each order came from (ad, campaign, search, social), for the analytics page.
export function upgrade7(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.v7'").get()) return;
  if (!(db.prepare("pragma table_info(orders)").all() as { name: string }[]).some((c) => c.name === "src")) db.exec("alter table orders add column src text not null default ''");
  db.prepare("insert into settings values('seeded.v7','1')").run();
}
// Discount codes on orders, and Urdu for the discount, stock and review request texts.
export function upgrade8(db: Database, urdu: Record<string, string>) {
  if (db.prepare("select 1 from settings where key='seeded.v8'").get()) return;
  const cols = (db.prepare("pragma table_info(orders)").all() as { name: string }[]).map((c) => c.name);
  if (!cols.includes("code")) db.exec("alter table orders add column code text not null default ''");
  if (!cols.includes("discount")) db.exec("alter table orders add column discount real not null default 0");
  if (db.prepare("select 1 from languages where code='ur'").get()) {
    const put = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)");
    for (const [k, v] of Object.entries(urdu)) if (/^page\.(ui\.(discountCode|applyCode|discount|codeOk|removeCode|code(Bad|Expired|Used|First|Min)|fewLeft|stockGone)|whatsapp\.msgReview)$/.test(k)) put.run(k, "ur", v);
    db.prepare("update texts set value=? where key='page.ui.outOfStock' and lang='ur' and value='فی الحال دستیاب نہیں'").run(urdu["page.ui.outOfStock"]);
  }
  db.prepare("update texts set value='Out of stock' where key='page.ui.outOfStock' and lang='en' and value='Not available right now'").run();
  db.prepare("insert into settings values('seeded.v8','1')").run();
}
// Urdu for the separate order review screen at checkout.
export function upgrade9(db: Database, urdu: Record<string, string>) {
  if (db.prepare("select 1 from settings where key='seeded.v9'").get()) return;
  if (db.prepare("select 1 from languages where code='ur'").get()) { const put = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)"); for (const [k, v] of Object.entries(urdu)) if (/^page\.ui\.(reviewOrder|reviewKicker|reviewTitle|reviewNote|yourItems|edit)$/.test(k)) put.run(k, "ur", v); }
  db.prepare("insert into settings values('seeded.v9','1')").run();
}
// The same hair oil in 125, 200 and 350 ml, priced by the 500 ml bottle's price per ml. Texts are copied in every language.
const SIZES: [number, Record<string, string>][] = [
  [125, { en: "125ml", ur: "125 ملی لیٹر", ar: "125 مل", es: "125 ml" }],
  [200, { en: "200ml", ur: "200 ملی لیٹر", ar: "200 مل", es: "200 ml" }],
  [350, { en: "350ml", ur: "350 ملی لیٹر", ar: "350 مل", es: "350 ml" }],
];
export function upgradeSizes(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.sizes'").get()) return;
  const rows = db.prepare("select id,data from items where type='product'").all() as { id: number; data: string }[];
  const src = rows.find((r) => JSON.parse(r.data).slug === "herbal-hair-oil");
  if (src) {
    const d = JSON.parse(src.data);
    const ml = parseInt(db.prepare("select value from texts where key=? and lang='en'").pluck().get(`item.${src.id}.size`) as string) || 500;
    const texts = db.prepare("select key,lang,value from texts where key like ?").all(`item.${src.id}.%`) as { key: string; lang: string; value: string }[];
    const put = db.prepare("insert or replace into texts(key,lang,value) values(?,?,?)");
    for (const [size, label] of SIZES) {
      const slug = `herbal-hair-oil-${size}ml`;
      if (rows.some((r) => JSON.parse(r.data).slug === slug)) continue;
      const price = typeof d.price === "number" ? Math.round((d.price * size) / ml / 5) * 5 : null;
      const sort = (db.prepare("select count(*) n from items where type='product'").get() as { n: number }).n;
      const id = Number(db.prepare("insert into items(type,sort,data) values('product',?,?)").run(sort, JSON.stringify({ slug, price, featured: false, inStock: d.inStock ?? true, images: d.images ?? [], packs: [] })).lastInsertRowid);
      for (const t of texts) { const k = t.key.slice(`item.${src.id}.`.length); put.run(`item.${id}.${k}`, t.lang, k === "size" ? label[t.lang] ?? `${size} ml` : t.value); }
    }
  }
  db.prepare("insert into settings values('seeded.sizes','1')").run();
}
// Video reviews, and reviews sorted by platform and type: new texts in every language the site already has, and the reviews line now mentions videos.
export const VIDEO_TEXTS: Record<string, Record<string, string>> = {
  ar: { "page.ui.pfInstagram": "إنستغرام", "page.ui.pfFacebook": "فيسبوك", "page.ui.pfWhatsapp": "واتساب", "page.ui.pfTiktok": "تيك توك", "page.ui.pfYoutube": "يوتيوب", "page.ui.pfGoogle": "جوجل", "page.ui.pfDaraz": "دراز", "page.ui.pfWebsite": "موقعنا الإلكتروني", "page.ui.pfEmail": "البريد الإلكتروني", "page.ui.pfPhone": "مكالمة هاتفية", "page.ui.pfPerson": "شخصيًا", "page.ui.pfOther": "أخرى", "page.ui.tyMessage": "رسالة", "page.ui.tyComment": "تعليق", "page.ui.tyVoice": "رسالة صوتية", "page.ui.tyVideo": "فيديو", "page.ui.tyPhoto": "صورة", "page.ui.tyStory": "قصة", "page.ui.tyPost": "منشور", "page.ui.tyReview": "مراجعة مكتوبة", "page.ui.tyOther": "أخرى", "page.ui.playVideo": "تشغيل الفيديو", "page.ui.videoFrom": "فيديو من {name}", "page.ui.watchOn": "شاهد على {site}", "page.reviews.text": "رسائل وتعليقات ورسائل صوتية ومقاطع فيديو حقيقية من أشخاص يستخدمون أصلي ناتشورالز." },
  es: { "page.ui.pfInstagram": "Instagram", "page.ui.pfFacebook": "Facebook", "page.ui.pfWhatsapp": "WhatsApp", "page.ui.pfTiktok": "TikTok", "page.ui.pfYoutube": "YouTube", "page.ui.pfGoogle": "Google", "page.ui.pfDaraz": "Daraz", "page.ui.pfWebsite": "Nuestro sitio web", "page.ui.pfEmail": "Correo electrónico", "page.ui.pfPhone": "Llamada telefónica", "page.ui.pfPerson": "En persona", "page.ui.pfOther": "Otro", "page.ui.tyMessage": "Mensaje", "page.ui.tyComment": "Comentario", "page.ui.tyVoice": "Nota de voz", "page.ui.tyVideo": "Video", "page.ui.tyPhoto": "Foto", "page.ui.tyStory": "Historia", "page.ui.tyPost": "Publicación", "page.ui.tyReview": "Reseña escrita", "page.ui.tyOther": "Otro", "page.ui.playVideo": "Reproducir video", "page.ui.videoFrom": "Video de {name}", "page.ui.watchOn": "Ver en {site}", "page.reviews.text": "Mensajes, comentarios, notas de voz y videos reales de personas que usan ASLI Naturals." },
};
const OLD_REVIEWS_TEXT: Record<string, string> = { ur: "اصلی نیچرلز استعمال کرنے والوں کے اصل پیغامات، تبصرے اور وائس نوٹس۔", ar: "رسائل وتعليقات ورسائل صوتية حقيقية من أشخاص يستخدمون أصلي ناتشورالز.", es: "Mensajes, comentarios y notas de voz reales de personas que usan ASLI Naturals.", en: "Real messages, comments and voice notes from people who use ASLI Naturals." };
export function upgrade10(db: Database, urdu: Record<string, string>) {
  if (db.prepare("select 1 from settings where key='seeded.v10'").get()) return;
  const all: Record<string, Record<string, string>> = { ...VIDEO_TEXTS, ur: Object.fromEntries(Object.entries(urdu).filter(([k]) => /^page\.(ui\.(pf\w+|ty\w+|playVideo|videoFrom|watchOn)|reviews\.text)$/.test(k))) };
  const put = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)"); const fix = db.prepare("update texts set value=? where key=? and lang=? and value=?");
  for (const { code } of db.prepare("select code from languages").all() as { code: string }[]) for (const [k, v] of Object.entries(all[code] ?? {})) {
    // only replace the reviews line if it was never changed in admin
    if (k === "page.reviews.text") fix.run(v, k, code, OLD_REVIEWS_TEXT[code] ?? "\0"); else put.run(k, code, v);
  }
  db.prepare("delete from texts where key='page.reviews.text' and lang='en' and value=?").run(OLD_REVIEWS_TEXT.en);
  // "Where it came from" is now two choices: the platform, and the type of review.
  const MAP: Record<string, [string, string]> = { dm: ["instagram", "message"], comment: ["instagram", "comment"], voice: ["whatsapp", "voice"], video: ["other", "video"], whatsapp: ["whatsapp", "message"], facebook: ["facebook", "message"], other: ["other", "message"] };
  for (const r of db.prepare("select id,data from items where type='review'").all() as { id: number; data: string }[]) { const d = JSON.parse(r.data); if (d.platform) continue; const [platform, format] = MAP[d.source] ?? MAP.other; delete d.source; db.prepare("update items set data=? where id=?").run(JSON.stringify({ ...d, platform, format }), r.id); }
  db.prepare("insert into settings values('seeded.v10','1')").run();
}
// Stock: a log of every stock change, starting stock for each product (the shop data is sample data), and "Only {n} left"
// without the word "bottles", since the shop now has jars, tubes and sprays too. Texts are only replaced if never changed in admin.
const START_STOCK: Record<string, number> = {
  "herbal-hair-oil": 64, "herbal-hair-oil-125ml": 120, "herbal-hair-oil-200ml": 85, "herbal-hair-oil-350ml": 8, "rosemary-hair-oil": 42, "onion-black-seed-hair-oil": 37,
  "cold-pressed-coconut-oil": 55, "pure-castor-oil": 6, "amla-bhringraj-hair-oil": 28, "sweet-almond-badam-oil": 46, "kalonji-black-seed-oil": 19, "argan-jojoba-repair-oil": 4,
  "hibiscus-methi-hair-oil": 0, "herbal-anti-hair-fall-shampoo": 72, "reetha-shikakai-shampoo": 33, "onion-kalonji-shampoo": 9, "tea-tree-anti-dandruff-shampoo": 51, "aloe-vera-gentle-shampoo": 24,
  "argan-smoothing-conditioner": 30, "hibiscus-moisture-conditioner": 14, "coconut-milk-conditioner": 3, "rosemary-peppermint-hair-serum": 26, "argan-frizz-control-serum": 40, "onion-hair-serum": 12,
  "rice-water-shine-serum": 7, "henna-amla-hair-mask": 22, "shea-deep-repair-mask": 0, "methi-yogurt-protein-mask": 16, "aloe-honey-hydrating-mask": 35, "rosemary-water-hair-mist": 48,
  "rice-water-hair-rinse": 27, "neem-tea-tree-scalp-tonic": 10, "flaxseed-aloe-hair-gel": 58, "shea-coconut-leave-in-cream": 21,
};
const FEW_LEFT: Record<string, [string, string]> = { // [old, new]
  en: ["Only {n} bottles left", "Only {n} left"], ur: ["صرف {n} بوتلیں باقی ہیں", "صرف {n} باقی ہیں"], ar: ["تبقّى {n} زجاجات فقط", "تبقّى {n} فقط"], es: ["Solo quedan {n} botellas", "Solo quedan {n}"],
};
export function upgradeStock(db: Database) {
  db.exec("create table if not exists stock_log(id integer primary key autoincrement, at text not null default (datetime('now')), product integer not null, change integer not null, after integer not null, why text not null, ref text not null default ''); create index if not exists stock_log_product on stock_log(product, id)");
  if (db.prepare("select 1 from settings where key='seeded.stock'").get()) return;
  const log = db.prepare("insert into stock_log(product,change,after,why) values(?,?,?,'edit')");
  for (const r of db.prepare("select id,data from items where type='product'").all() as { id: number; data: string }[]) {
    const d = JSON.parse(r.data); if (d.stock !== null && d.stock !== undefined && d.stock !== "") continue; // already counted in admin
    const n = START_STOCK[d.slug] ?? 25; db.prepare("update items set data=? where id=?").run(JSON.stringify({ ...d, stock: n }), r.id); if (n) log.run(r.id, n, n);
  }
  const fix = db.prepare("update texts set value=? where key='page.ui.fewLeft' and lang=? and value=?");
  for (const [lang, [old, now]] of Object.entries(FEW_LEFT)) fix.run(now, lang, old);
  db.prepare("insert into settings values('seeded.stock','1')").run();
}
// "All {n} left are in your bag": shown instead of Add to Cart when the customer's bag already holds every unit in stock.
const ALL_IN_BAG: Record<string, string> = { ur: "باقی تمام {n} آپ کی ٹوکری میں ہیں", ar: "كل الـ{n} المتبقية في سلتك", es: "Las {n} que quedan ya están en tu cesta" };
export function upgradeStockText(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.stock2'").get()) return;
  const put = db.prepare("insert or ignore into texts(key,lang,value) values('page.ui.allInBag',?,?)");
  for (const { code } of db.prepare("select code from languages").all() as { code: string }[]) if (ALL_IN_BAG[code]) put.run(code, ALL_IN_BAG[code]);
  db.prepare("insert into settings values('seeded.stock2','1')").run();
}
// Cart: out of stock items stay in the bag but are left out of the order, and a line with more than is left is lowered.
const CART_STOCK: Record<string, Record<string, string>> = {
  ur: { notInOrder: "آپ کے آرڈر میں شامل نہیں", qtyLowered: "صرف {n} باقی ہیں، اس لیے تعداد کم کر دی گئی" },
  ar: { notInOrder: "غير مشمول في طلبك", qtyLowered: "تبقّى {n} فقط، لذا خفّضنا الكمية" },
  es: { notInOrder: "No se incluye en tu pedido", qtyLowered: "Solo quedan {n}, así que bajamos la cantidad" },
};
export function upgradeCartStock(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.stock3'").get()) return;
  const put = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)");
  for (const { code } of db.prepare("select code from languages").all() as { code: string }[]) for (const [k, v] of Object.entries(CART_STOCK[code] ?? {})) put.run(`page.ui.${k}`, code, v);
  db.prepare("insert into settings values('seeded.stock3','1')").run();
}
