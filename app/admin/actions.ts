"use server";
import crypto from "node:crypto"; import fs from "node:fs/promises"; import path from "node:path"; import sharp from "sharp"; import { PINS } from "@/lib/pins"; import { keepSlug } from "@/lib/old-links";
import { redirect } from "next/navigation"; import { revalidatePath } from "next/cache";
import { db, UPLOADS } from "@/lib/db"; import { moveStock, writeStock } from "@/lib/stock"; import { stockOf } from "@/lib/packs"; import { norm } from "@/lib/discount"; import { checkPassword, endSession, hasAdmin, hashPassword, requireAdmin, requireSuper, startSession } from "@/lib/auth";
import { defaultLang, items, languages, money, text, type Media } from "@/lib/content"; import { ITEM_TYPES, PAGES } from "@/lib/schema"; import { COLORS, HEX } from "@/lib/theme-defaults"; import { fontNames } from "@/lib/theme"; import { BUILTIN } from "@/lib/fonts"; import { cities, ship } from "@/lib/shipping"; import { SLIDER } from "@/lib/slider"; import { fillPictureAlts } from "@/lib/picture-alts"; import { limited } from "@/lib/limit"; import { allTexts, progress } from "@/lib/admin-view"; import { bundles, MAX_PACK } from "@/lib/packs"; import { isStatus } from "@/lib/orders"; import { isPay, PAY_NAMES } from "@/lib/pay"; import { phoneNumber, pretty } from "@/lib/phone"; import { feeFor } from "@/lib/shipping"; import { videoLink, VIDEO_SITES } from "@/lib/video";
import { tags } from "@/lib/analytics"; import { ADD_TO_CART } from "@/lib/add-to-cart";
const str = (f: FormData, k: string, max = 20000) => { const v = f.get(k); return typeof v === "string" ? v.replace(/\r\n/g, "\n").trim().slice(0, max) : ""; };
const done = (url: string, msg = "Saved", bad = false): never => { revalidatePath("/", "layout"); redirect(`${url}${url.includes("?") ? "&" : "?"}${bad ? "error" : "ok"}=${encodeURIComponent(msg)}`); };
const langOf = (f: FormData) => languages().find((l) => l.code === str(f, "lang"))?.code ?? defaultLang().code;
function saveText(key: string, lang: string, value: string, def = "") {
  if (lang === defaultLang().code) { if (value !== text(key, lang, def)) db().prepare("insert or replace into texts values(?,?,?)").run(key, lang, value); }
  else if (value) db().prepare("insert or replace into texts values(?,?,?)").run(key, lang, value); else db().prepare("delete from texts where key=? and lang=?").run(key, lang);
}
const setting = (k: string, v: string) => db().prepare("insert or replace into settings values(?,?)").run(k, v);
const num = (v: string) => { const n = Number(v); return v !== "" && Number.isFinite(n) && n >= 0 ? n : null; };
const mediaId = (v: string) => (db().prepare("select id from media where id=?").get(Number(v)) as { id: number } | undefined)?.id ?? null;

export async function setup(f: FormData) {
  const back = "/admin/setup"; if (hasAdmin()) redirect("/admin/login");
  if (await limited("setup", 10, 10, true)) done(back, "Too many tries. Wait a few minutes.", true);
  if (process.env.NODE_ENV === "production") { const c = process.env.SETUP_CODE ?? "", g = str(f, "code"); const h = (x: string) => crypto.createHash("sha256").update(x).digest(); if (!c || !crypto.timingSafeEqual(h(c), h(g))) done(back, "The setup code is wrong or SETUP_CODE is not set on the server.", true); }
  const email = str(f, "email", 200).toLowerCase(), p = String(f.get("password") ?? "");
  if (!/^\S+@\S+\.\S+$/.test(email)) done(back, "Enter a correct email.", true);
  if (p.length < 10 || p.length > 200) done(back, "Use a password with at least 10 characters.", true); if (p !== f.get("again")) done(back, "The two passwords are different.", true);
  const r = db().prepare("insert into admins(email,hash) select ?,? where not exists(select 1 from admins)").run(email, hashPassword(p));
  if (!r.changes) redirect("/admin/login"); await startSession(Number(r.lastInsertRowid)); redirect("/admin");
}
export async function login(f: FormData) {
  if (await limited("login", 10, 10, true)) done("/admin/login", "Too many tries. Wait 10 minutes.", true);
  const a = db().prepare("select * from admins where email=?").get(str(f, "email", 200).toLowerCase()) as { id: number; hash: string } | undefined;
  const ok = checkPassword(String(f.get("password") ?? "").slice(0, 200), a?.hash ?? "00".repeat(16) + ":" + "00".repeat(64));
  if (!a || !ok) return done("/admin/login", "Wrong email or password.", true); await startSession(a.id); redirect("/admin");
}
export async function logout() { await endSession(); redirect("/admin/login"); }
export async function changePassword(f: FormData) {
  const me = await requireAdmin(); const a = db().prepare("select hash from admins where id=?").get(me.id) as { hash: string }; const p = String(f.get("password") ?? "");
  if (!checkPassword(String(f.get("old") ?? "").slice(0, 200), a.hash)) done("/admin/account", "The old password is wrong.", true); if (p.length < 10 || p.length > 200 || p !== f.get("again")) done("/admin/account", "Use at least 10 characters, typed the same twice.", true);
  db().prepare("update admins set hash=? where id=?").run(hashPassword(p), me.id); db().prepare("delete from sessions where admin_id=?").run(me.id); await startSession(me.id); done("/admin/account", "Password changed");
}
export async function savePage(f: FormData) {
  await requireAdmin(); const page = str(f, "page"); if (!PAGES[page]) return; const lang = langOf(f); const back = `/admin/pages/${page}?lang=${lang}`;
  for (const x of PAGES[page].fields) if (x.kind === "color" && str(f, x.name) && !HEX.test(str(f, x.name))) done(back, `${x.label}: use a colour like #10291F`, true);
  // Pictures uploaded right on this page: stored first, then added to Pictures in the same save.
  const ups: Record<string, string> = {};
  for (const x of PAGES[page].fields) if (x.kind === "image") { const up = f.get(`${x.name}__file`); if (up instanceof File && up.size) { const name = await storeImage(up); if (!name) done(back, `${x.label}: ${BADIMG}`, true); ups[x.name] = name!; } }
  db().transaction(() => { for (const x of PAGES[page].fields) { const k = `page.${page}.${x.name}`; if (!f.has(x.name) && !ups[x.name]) continue; const v = str(f, x.name);
    if (x.i18n) saveText(k, lang, v, x.def);
    else if (x.kind === "image") {
      if (ups[x.name]) { // a new upload: named after the page and the spot, and it keeps the old picture's description in every language
        const old = mediaId(v) ?? (db().prepare("select id from media where key=?").get(x.def) as { id: number } | undefined)?.id; const id = Number(db().prepare("insert into media(label,file) values(?,?)").run(`${PAGES[page].label}: ${x.label}`.slice(0, 120), ups[x.name]).lastInsertRowid);
        if (old) { const d = defaultLang().code, was = db().prepare("select label from media where id=?").get(old) as { label: string }; db().prepare("insert or ignore into texts(key,lang,value) values(?,?,?)").run(`media.${id}.alt`, d, text(`media.${old}.alt`, d, was.label)); db().prepare("insert or ignore into texts(key,lang,value) select ?, lang, value from texts where key=?").run(`media.${id}.alt`, `media.${old}.alt`); } else { const d = defaultLang().code; db().prepare("insert or ignore into texts(key,lang,value) values(?,?,?)").run(`media.${id}.alt`, d, text("page.site.brand", d, "ASLI Naturals")); db().prepare("insert or ignore into texts(key,lang,value) select ?, lang, value from texts where key='page.site.brand'").run(`media.${id}.alt`); } // a spot that had no picture: described with the brand name, in every language
        setting(k, String(id));
      } else { const m = mediaId(v); if (m) setting(k, String(m)); else if (!x.def) db().prepare("delete from settings where key=?").run(k); } // empty: only pictures that may be left empty
    } else if (x.kind === "color") { if (!v || HEX.test(v)) setting(k, v); } else if (x.kind === "number") setting(k, num(v) === null ? "" : String(num(v))); else setting(k, v); } })();
  done(back);
}
// Ad and statistics tags. Each is checked against its usual format, so nothing else can be put on the site.
export async function saveAnalytics(f: FormData) {
  await requireAdmin(); const back = "/admin/analytics"; const ga4 = str(f, "ga4", 30).toUpperCase(), meta = f.has("meta") ? str(f, "meta", 30).replace(/\D/g, "") : tags().meta, tiktok = str(f, "tiktok", 40).toUpperCase();
  if (ga4 && !/^G-[A-Z0-9]{4,20}$/.test(ga4)) return done(back, "The Google Analytics id looks like G-ABC123XYZ.", true);
  if (meta && !/^\d{5,20}$/.test(meta)) return done(back, "The Meta Pixel id is a long number, like 123456789012345.", true);
  if (tiktok && !/^[A-Z0-9]{10,30}$/.test(tiktok)) return done(back, "The TikTok Pixel id looks like C4ABCDEF1234567890.", true);
  setting("analytics", JSON.stringify({ ...tags(), ga4, meta, tiktok })); done(back);
}
// The Clarity Project ID, also found inside a pasted project address or the whole tracking code. "": empty, null: not an id.
const clarityId = (v: string) => { const id = (v.match(/clarity\.microsoft\.com\/projects\/view\/([a-z0-9]+)/i)?.[1] ?? v.match(/clarity\.ms\/tag\/([a-z0-9]+)/i)?.[1] ?? v.match(/["']script["']\s*,\s*["']([a-z0-9]+)["']/i)?.[1] ?? v.trim()).toLowerCase(); return id === "" || /^[a-z0-9]{6,20}$/.test(id) ? id : null; };
export async function saveSeo(f: FormData) {
  await requireAdmin(); const back = "/admin/seo"; let url = str(f, "url", 200).replace(/\/+$/, ""); if (url) { try { const u = new URL(url); if (!/^https?:$/.test(u.protocol) || u.pathname !== "/" || u.search || u.hash) throw 0; url = u.origin; } catch { return done(back, "The address must look like https://your-domain.com", true); } }
  const code = (k: string) => { const v = str(f, k, 300); return (v.match(/content=["']([^"']+)/)?.[1] ?? v).replace(/[^\w.=-]/g, ""); };
  const meta = str(f, "meta", 40).replace(/\s/g, ""); if (meta && !/^\d{5,20}$/.test(meta)) return done(back, "The Meta Pixel id is a long number, like 123456789012345.", true);
  const clarity = clarityId(str(f, "clarity", 2000)); if (clarity === null) return done(back, "The Clarity Project ID is about 10 letters and numbers, like abcd1234ef. You can also paste the project's address or the whole Clarity code.", true);
  setting("seo", JSON.stringify({ url, google: code("google"), bing: code("bing"), index: f.get("index") === "on" })); setting("analytics", JSON.stringify({ ...tags(), meta, clarity })); done(back);
}
const badShip = (m: string) => done("/admin/shipping", m, true);
export async function saveShipping(f: FormData) {
  await requireAdmin(); const from = str(f, "from"); if (from && !cities().some((c) => c.name === from)) badShip("Choose a city from the list.");
  const kms = f.getAll("km").map((v) => String(v).trim()), fees = f.getAll("fee").map((v) => String(v).trim()), rates = f.getAll("rate").map((v) => String(v).trim()); const bands: { km: number; fee: number; rate?: number }[] = [];
  kms.forEach((k, i) => { const fee = fees[i] ?? ""; if (!k && !fee) return; const a = num(k), b = num(fee); if (a === null || b === null) return badShip("Each row needs both a distance and a fee."); const r = num(rates[i] ?? ""); bands.push(r === null ? { km: a, fee: b } : { km: a, fee: b, rate: r }); });
  if (new Set(bands.map((b) => b.km)).size !== bands.length) badShip("Two rows have the same distance.");
  for (const k of ["beyond", "freeFrom", "flat", "freeBottles", "perKm", "minFee"]) if (str(f, k) && num(str(f, k)) === null) badShip("Enter numbers of 0 or more.");
  const mode = str(f, "mode") === "flat" ? "flat" : str(f, "mode") === "perkm" ? "perkm" : "distance"; if (mode === "flat" && num(str(f, "flat")) === null) badShip("Enter the flat fee."); if (mode === "perkm" && !num(str(f, "perKm"))) badShip("Enter the price per km.");
  const fb = num(str(f, "freeBottles")); setting("shipping", JSON.stringify({ from, address: str(f, "address", 300), mode, flat: num(str(f, "flat")), perKm: num(str(f, "perKm")), minFee: num(str(f, "minFee")), bands: bands.sort((a, b) => a.km - b.km), beyond: num(str(f, "beyond")), freeFrom: num(str(f, "freeFrom")), freeBottles: fb === null || fb < 1 ? null : Math.round(fb) })); done("/admin/shipping");
}
export async function saveItem(f: FormData) {
  await requireAdmin(); const type = str(f, "type"), T = Object.hasOwn(ITEM_TYPES, type) ? ITEM_TYPES[type] : null; if (!T) return; const lang = langOf(f); let id = Number(str(f, "id")) || 0; const back = `/admin/items/${type}/${id || "new"}`; const dropFiles: string[] = [];
  const old = id ? (db().prepare("select data from items where id=? and type=?").get(id, type) as { data: string } | undefined) : undefined; if (id && !old) return done(`/admin/items/${type}`, "That item no longer exists.", true);
  const data: Record<string, unknown> = old ? JSON.parse(old.data) : {};
  for (const x of T.fields) if (!x.i18n) { const v = str(f, x.name);
    if (x.kind === "bool") data[x.name] = f.get(x.name) === "on"; else if (x.kind === "number") { if (v && num(v) === null) done(back, `${x.label}: enter a number, 0 or more.`, true); data[x.name] = num(v); }
    else if (x.kind === "image") { const up = f.get(`${x.name}__file`); if (up instanceof File && up.size) { const name = await storeImage(up); if (!name) done(back, BADIMG, true); data[x.name] = Number(db().prepare("insert into media(label,file) values(?,?)").run(`${T.label}: ${str(f, T.title, 60) || up.name.slice(0, 60)}`, name).lastInsertRowid); } else data[x.name] = mediaId(v); }
    else if (x.kind === "packs") { let rows: unknown; try { rows = JSON.parse(v || "[]"); } catch { rows = null; } if (!Array.isArray(rows) || rows.length > 10) done(back, `${x.label}: something went wrong. Try again.`, true); const list = bundles(rows); if (list.length !== (rows as unknown[]).length) done(back, `${x.label}: each pack needs 2 to ${MAX_PACK} bottles, a price of 0 or more, and a different number of bottles.`, true); data[x.name] = list; }
    else if (x.kind === "audio" || x.kind === "video") { const video = x.kind === "video"; const old = typeof data[x.name] === "string" ? data[x.name] as string : ""; const up = f.get(`${x.name}__file`); let next = v === old ? old : ""; if (up instanceof File && up.size) { const name = video ? await storeVideo(up) : await storeAudio(up); if (!name) done(back, video ? BADVIDEO : BADAUDIO, true); next = name!; } if (old && old !== next) dropFiles.push(old); data[x.name] = next; }
    else if (x.kind === "images") data[x.name] = v.split(",").map(mediaId).filter(Boolean); else if (x.name === "category") data[x.name] = Number(v); else if (x.name === "sizeId") { if (!items("size", defaultLang().code, true).some((s) => String(s.id) === v)) done(back, "Size: choose a size from the list. You can add sizes under Product sizes.", true); data[x.name] = Number(v); }
    else if (x.name === "group" && type === "product") { if (!items("ptype", defaultLang().code, true).some((s) => String(s.id) === v)) done(back, "Product type: choose a type from the list. You can add types under Product types.", true); data[x.name] = Number(v); }
    else if (x.kind === "color") { if (v && !HEX.test(v)) done(back, `${x.label}: use a colour like #10291F`, true); data[x.name] = v; }
    else if (x.kind === "date") { if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) done(back, `${x.label}: choose a date.`, true); data[x.name] = v; }
    else if (x.kind === "url") { if (v && !/^https?:\/\/\S+$/.test(v)) done(back, "The link must start with https://", true);
      if (x.name === "videoUrl" && v) { const link = await fullVideoLink(v.slice(0, 500)); if (!link) done(back, `Video link: use a link to a video on ${VIDEO_SITES}.`, true); data[x.name] = link; } else data[x.name] = v; } else if (x.name === "slug") { const s = v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); if (!s) done(back, "Enter a web address name with English letters.", true); if ((db().prepare("select id,data from items where type=? and id!=?").all(type, id) as { data: string }[]).some((r) => JSON.parse(r.data).slug === s)) done(back, "That web address name is already used.", true); data[x.name] = s; } else data[x.name] = v; }
  if (type === "product" && old) data.oldSlugs = keepSlug(data, JSON.parse(old.data).slug); // links with the earlier name keep working
  if (type === "coupon") { const code = norm(String(data.code ?? "")); if (!/^[A-Z0-9_-]{2,30}$/.test(code)) done(back, "Code: use 2 to 30 letters or numbers, no spaces.", true); data.code = code;
    if ((db().prepare("select data from items where type='coupon' and id!=?").all(id) as { data: string }[]).some((r) => norm(String(JSON.parse(r.data).code ?? "")) === code)) done(back, `There is already a code ${code}.`, true);
    if (!(Number(data.amount) > 0) || (data.kind !== "fixed" && Number(data.amount) > 100)) done(back, "Discount: enter more than 0 (at most 100 for percent).", true);
    if (data.starts && data.expires && String(data.starts) > String(data.expires)) done(back, "The last day is before the start day.", true); }
  if (type === "payment") { if (!["cod", "manual"].includes(String(data.format))) done(back, "How the customer pays: choose one from the list.", true);
    if (data.format === "manual") { data.iban = String(data.iban ?? "").replace(/\s+/g, "").toUpperCase(); if (!data.account && !data.iban) done(back, "Enter the account number, wallet number or IBAN, so customers know where to send the money.", true); if (data.iban && !/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(String(data.iban))) done(back, "IBAN: this does not look right. It looks like PK64MEZN0099530102308868.", true); } }
  if (type === "cofield") { if (!["text", "long", "number", "choice", "tick"].includes(String(data.format))) done(back, "Type of answer: choose one from the list.", true); if (lang === defaultLang().code) { if (!str(f, "label")) done(back, "Question or label cannot be empty.", true); if (data.format === "choice" && str(f, "options").split("\n").filter((x) => x.trim()).length < 2) done(back, "Choices: enter at least 2, one on each line.", true); } }
  if (type === "slider" && lang === defaultLang().code && !str(f, "text")) done(back, "Text cannot be empty. To take a slider off the site, hide it.", true);
  if (type === "size") { if (!(Number(data.amount) > 0)) done(back, "Amount: enter a number more than 0, like 500.", true); if (!["ml", "l", "g", "kg", "oz", "pcs"].includes(String(data.unit))) done(back, "Unit: choose one from the list.", true); }
  if (type === "review") {
    // Only what fits the chosen type is kept, like the video for a video review.
    const keep = (x: { when?: string[]; unless?: string[] }) => (!x.when || x.when.includes(String(data.format))) && !x.unless?.includes(String(data.format));
    for (const x of T.fields) if (!keep(x)) { const v = data[x.name]; if ((x.kind === "audio" || x.kind === "video") && typeof v === "string" && v) dropFiles.push(v); data[x.name] = x.kind === "image" ? null : ""; }
    if (data.format === "video" && !data.video && !data.videoUrl) done(back, "Upload the video, or paste its link.", true);
    if (data.format === "voice" && !data.audio) done(back, "Upload the voice note.", true);
    if (!["1", "2", "3", "4", "5"].includes(String(data.rating))) done(back, "Choose the stars, from 1 to 5.", true);
    if (!data.image && !data.audio && !data.video && !data.videoUrl && !str(f, "quote")) done(back, "Add a photo or screenshot, or type their words.", true);
  }
  if (!id && T.fields.find((x) => x.name === T.title)?.i18n && !str(f, T.title)) done(back, `${T.fields.find((x) => x.name === T.title)!.label} cannot be empty.`, true);
  // Stock: only changed if the number in the box was changed, so orders placed while this page was open are not undone. The change is logged.
  const stockSet = type === "product" ? { next: stockOf(data), touched: !id || str(f, "stock__was") !== str(f, "stock") } : null; if (stockSet) data.stock = old ? JSON.parse(old.data).stock ?? null : null;
  if (type === "product" && str(f, "stock") && !Number.isInteger(Number(str(f, "stock")))) done(back, "How many you have in stock: enter a whole number, like 25.", true);
  db().transaction(() => {
    if (stockSet && id) data.stock = (JSON.parse((db().prepare("select data from items where id=?").get(id) as { data: string }).data)).stock ?? null; // the latest number, after any new orders
    if (id) db().prepare("update items set data=?,published=? where id=?").run(JSON.stringify(data), f.get("published") === "on" ? 1 : 0, id);
    else id = Number(db().prepare("insert into items(type,sort,published,data) values(?,(select coalesce(max(sort),-1)+1 from items where type=?),?,?)").run(type, type, f.get("published") === "on" ? 1 : 0, JSON.stringify(data)).lastInsertRowid);
    for (const x of T.fields) if (x.i18n && f.has(x.name)) saveText(`item.${id}.${x.name}`, lang, str(f, x.name));
    if (stockSet?.touched) writeStock(id, stockSet.next, "edit");
    fillPictureAlts(db()); // a picture uploaded here gets its description in every language
  }).immediate();
  for (const a of dropFiles) await dropFile(a);
  done(`/admin/items/${type}/${id}?lang=${lang}`);
}
export async function moveItem(f: FormData) {
  await requireAdmin(); const type = str(f, "type"), id = Number(str(f, "id")); const ids = (db().prepare("select id from items where type=? order by sort,id").all(type) as { id: number }[]).map((r) => r.id);
  // Lists with home page items (lib/pins.ts: featured products, home page ingredients) show those first, so an item moves
  // past the next item of its own kind. Among the home page items this is also their order on the home page.
  const pin = Object.hasOwn(PINS, type) ? PINS[type] : null; const feat = !!pin && str(f, "among") === "pinned"; const isFeat = (x: number) => !!pin && !!JSON.parse((db().prepare("select data from items where id=?").get(x) as { data: string }).data)[pin.field];
  const pick = pin ? ids.filter((x) => isFeat(x) === isFeat(id)) : ids;
  const k = pick.indexOf(id), other = pick[k + (str(f, "dir") === "up" ? -1 : 1)]; const i = ids.indexOf(id), j = other === undefined || k < 0 ? -1 : ids.indexOf(other); if (i >= 0 && j >= 0 && j < ids.length) { [ids[i], ids[j]] = [ids[j], ids[i]]; db().transaction(() => ids.forEach((x, n) => db().prepare("update items set sort=? where id=?").run(n, x)))(); } done(`/admin/items/${type}${feat ? "?show=pinned" : ""}`, "Order saved");
}
// Show or hide one item on the site, straight from the list.
export async function toggleItem(f: FormData) {
  await requireAdmin(); const type = str(f, "type"), id = Number(str(f, "id")); db().prepare("update items set published=1-published where id=? and type=?").run(id, type); done(`/admin/items/${type}`, str(f, "on") === "1" ? "Hidden from the site" : "Shown on the site");
}
// Put an item on the home page, or take it off, straight from its list (featured products, home page ingredients). Others stay as they are.
export async function togglePin(f: FormData) {
  await requireAdmin(); const type = str(f, "type"), pin = Object.hasOwn(PINS, type) ? PINS[type] : null; if (!pin) done("/admin", "Unknown list", true); const p = pin!;
  const id = Number(str(f, "id")), on = str(f, "on") === "1", back = `/admin/items/${type}${str(f, "back") === "pinned" ? "?show=pinned" : ""}`;
  db().transaction(() => { const r = db().prepare("select data from items where id=? and type=?").get(id, type) as { data: string } | undefined; if (r) db().prepare("update items set data=? where id=?").run(JSON.stringify({ ...JSON.parse(r.data), [p.field]: !on }), id); }).immediate();
  done(back, on ? p.okOff : p.okOn);
}
// The site-wide Add to Cart switch. The form says which way to go, so a double tap does not flip it back.
export async function toggleAddToCart(f: FormData) {
  await requireAdmin(); const on = str(f, "on") === "1", back = str(f, "back") === "/admin/items/product" ? "/admin/items/product" : "/admin";
  setting(ADD_TO_CART, on ? "on" : "off"); done(back, on ? "Add to Cart is on: customers see the button again" : "Add to Cart is off: hidden on the whole site");
}
// The switch for all sliders together, on the Sliders list.
export async function toggleSlider(f: FormData) {
  await requireAdmin(); const on = str(f, "on") === "1"; setting(SLIDER, on ? "on" : "off"); done("/admin/items/slider", on ? "Sliders are on" : "Sliders are off: hidden on the whole site");
}
// Show a hidden product on the site as "Coming soon" (a card with a badge that cannot be bought), or stop that, straight from the Products list.
export async function toggleSoon(f: FormData) {
  await requireAdmin(); const id = Number(str(f, "id")), on = str(f, "on") === "1", back = `/admin/items/product${["soon", "hidden"].includes(str(f, "back")) ? `?show=${str(f, "back")}` : ""}`;
  const r = db().prepare("select data,published from items where id=? and type='product'").get(id) as { data: string; published: number } | undefined;
  if (!r) done(back, "Product not found", true);
  if (r!.published && !on) done(back, "Only hidden products can be Coming soon. Press Hide first.", true);
  db().prepare("update items set data=? where id=?").run(JSON.stringify({ ...JSON.parse(r!.data), comingSoon: !on }), id);
  done(back, on ? "No longer shown as Coming soon" : "Shown on the site as Coming soon. It cannot be bought until you press Show.");
}
export async function deleteItem(f: FormData) {
  const type = str(f, "type"), id = Number(str(f, "id")); await requireSuper(`/admin/items/${encodeURIComponent(type)}`);
  if (type === "size" && (db().prepare("select data from items where type='product'").all() as { data: string }[]).some((r) => Number(JSON.parse(r.data).sizeId) === id)) done(`/admin/items/${type}`, "Some products use this size. Choose another size for them first.", true);
  if (type === "ptype" && (db().prepare("select data from items where type='product'").all() as { data: string }[]).some((r) => Number(JSON.parse(r.data).group) === id)) done(`/admin/items/${type}`, "Some products have this type. Choose another type for them first.", true);
  if (type === "category" && (db().prepare("select data from items where type='ingredient'").all() as { data: string }[]).some((r) => Number(JSON.parse(r.data).category) === id)) done(`/admin/items/${type}`, "Move or delete the ingredients in this category first.", true);
  const row = db().prepare("select data from items where id=? and type=?").get(id, type) as { data: string } | undefined;
  db().transaction(() => { if (db().prepare("delete from items where id=? and type=?").run(id, type).changes) db().prepare("delete from texts where key like ?").run(`item.${id}.%`); })();
  const d = row ? JSON.parse(row.data) : {}; for (const k of ["audio", "video"]) if (typeof d[k] === "string" && d[k]) await dropFile(d[k]); done(`/admin/items/${type}`, "Deleted");
}
async function storeImage(file: FormDataEntryValue | null): Promise<string | null> {
  if (!(file instanceof File) || !file.size || file.size > 10 * 1024 * 1024) return null;
  try { const input = Buffer.from(await file.arrayBuffer()); const meta = await sharp(input, { limitInputPixels: 60e6 }).metadata(); if (!["jpeg", "png", "webp", "avif", "heif", "gif"].includes(meta.format ?? "")) return null;
    const name = crypto.randomBytes(10).toString("hex") + ".webp"; await sharp(input, { limitInputPixels: 60e6 }).rotate().resize(2000, 2000, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(UPLOADS, name)); return name; } catch { return null; }
}
const BADIMG = "That picture could not be used. Choose a JPG, PNG, WebP or AVIF under 10 MB.";
const BADAUDIO = "That voice note could not be used. Choose an MP3, M4A, OGG, OPUS or WAV file under 15 MB.";
// Voice notes are kept as they are. The type is read from the file itself, not from its name.
async function storeAudio(file: File): Promise<string | null> {
  if (file.size > 15 * 1024 * 1024) return null; const b = Buffer.from(await file.arrayBuffer()); const at = (i: number, s: string) => b.subarray(i, i + s.length).toString("latin1") === s;
  const ext = at(0, "ID3") || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) ? "mp3" : at(0, "OggS") ? "ogg" : at(0, "RIFF") && at(8, "WAVE") ? "wav" : at(4, "ftyp") ? "m4a" : at(0, "\x1a\x45\xdf\xa3") ? "webm" : "";
  if (!ext) return null; const name = crypto.randomBytes(10).toString("hex") + "." + ext; await fs.writeFile(path.join(/*turbopackIgnore: true*/ UPLOADS, name), b); return name;
}
const BADVIDEO = "That video could not be used. Choose an MP4, MOV or WebM video under 100 MB.";
// Videos are kept as they are, like voice notes. MP4 and MOV start with "ftyp"; WebM with its own mark.
async function storeVideo(file: File): Promise<string | null> {
  if (file.size > 100 * 1024 * 1024) return null; const b = Buffer.from(await file.arrayBuffer()); const at = (i: number, s: string) => b.subarray(i, i + s.length).toString("latin1") === s;
  const brand = at(4, "ftyp") ? b.subarray(8, 12).toString("latin1") : ""; if (/^M4[ABP] $/.test(brand)) return null;
  const ext = brand === "qt  " ? "mov" : brand ? "mp4" : at(0, "\x1a\x45\xdf\xa3") ? "webm" : "";
  if (!ext) return null; const name = crypto.randomBytes(10).toString("hex") + "." + ext; await fs.writeFile(path.join(/*turbopackIgnore: true*/ UPLOADS, name), b); return name;
}
// Short TikTok and Facebook share links (vm.tiktok.com, fb.watch) are opened once to find the full video link.
async function fullVideoLink(v: string): Promise<string | null> {
  let link = videoLink(v); if (!link) return null; let url = link.url;
  if (!link.embed || link.site === "Facebook" && /^(www\.)?fb\.watch$/.test(new URL(url).hostname)) {
    try { const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(6000), headers: { "User-Agent": "Mozilla/5.0" } }); const next = videoLink(r.url); if (next && next.site === link.site && (next.embed || !link.embed)) { link = next; url = next.url; } } catch {}
  }
  return url;
}
// Removes a voice note or video file once no review uses it any more.
async function dropFile(file: string) { if (!/^[a-f0-9]+\.[a-z0-9]+$/.test(file)) return; if ((db().prepare("select data from items where type='review'").all() as { data: string }[]).some((r) => { const d = JSON.parse(r.data); return d.audio === file || d.video === file; })) return; await fs.unlink(path.join(UPLOADS, file)).catch(() => {}); }
async function drop(file: string) { if (!db().prepare("select 1 from media where file=?").get(file)) await fs.unlink(path.join(UPLOADS, path.basename(file))).catch(() => {}); }
export async function replaceMedia(f: FormData) {
  await requireAdmin(); const m = db().prepare("select * from media where id=?").get(Number(str(f, "id"))) as Media | undefined; if (!m) return; const name = await storeImage(f.get("file")); if (!name) return done("/admin/media", BADIMG, true);
  db().prepare("update media set file=?,placeholder=0,note='',rev=rev+1 where id=?").run(name, m.id); if (m.file !== m.default_file) await drop(m.file); done("/admin/media", `${m.label}: picture replaced everywhere it is used`);
}
export async function resetMedia(f: FormData) {
  await requireAdmin(); const m = db().prepare("select * from media where id=?").get(Number(str(f, "id"))) as Media | undefined; if (!m?.default_file) return;
  db().prepare("update media set file=default_file,rev=rev+1 where id=?").run(m.id); if (m.file !== m.default_file) await drop(m.file); done("/admin/media", `${m.label}: default picture is back`);
}
export async function addMedia(f: FormData) {
  await requireAdmin(); const name = await storeImage(f.get("file")); if (!name) return done("/admin/media", BADIMG, true); db().prepare("insert into media(label,file) values(?,?)").run(str(f, "label", 100) || "New picture", name); done("/admin/media", "Picture added");
}
export async function describeMedia(f: FormData) {
  await requireAdmin(); const id = Number(str(f, "id")), lang = langOf(f); if (!mediaId(String(id))) return; db().prepare("update media set label=? where id=?").run(str(f, "label", 100) || "Picture", id); saveText(`media.${id}.alt`, lang, str(f, "alt", 300)); done(`/admin/media?lang=${lang}`);
}
export async function deleteMedia(f: FormData) {
  await requireSuper("/admin/media"); const m = db().prepare("select * from media where id=?").get(Number(str(f, "id"))) as Media | undefined; if (!m || m.default_file) return;
  const used = (db().prepare("select data from items").all() as { data: string }[]).some((r) => { const d = JSON.parse(r.data); return d.image === m.id || d.homeImage === m.id || d.images?.includes(m.id); }) || (db().prepare("select value from settings where key like 'page.%Image%' or key like 'page.%image%'").all() as { value: string }[]).some((s) => s.value === String(m.id));
  if (used) done("/admin/media", "This picture is in use. Choose another picture there first.", true); db().prepare("delete from media where id=?").run(m.id); db().prepare("delete from texts where key like ?").run(`media.${m.id}.%`); await drop(m.file); done("/admin/media", "Deleted");
}
export async function saveTheme(f: FormData) {
  await requireAdmin(); const colors: Record<string, string> = {}; for (const c of COLORS) { const v = str(f, "c-" + c.key); if (!HEX.test(v)) done("/admin/theme", `${c.label}: use a colour like #10291F`, true); colors[c.key] = v; }
  const names = fontNames(); const fonts: Record<string, string> = {}; for (const k of ["heading", "body", "mono"]) { const v = str(f, "f-" + k); if (names.includes(v)) fonts[k] = v; }
  const scale = Math.min(130, Math.max(85, Number(str(f, "scale")) || 100)); setting("theme", JSON.stringify({ colors, fonts, scale })); done("/admin/theme", "Theme saved. The site uses it now.");
}
export async function resetTheme() { await requireSuper("/admin/theme", "Only a super admin can reset the design."); db().prepare("delete from settings where key='theme'").run(); done("/admin/theme", "Design defaults are back"); }
export async function addFont(f: FormData) {
  await requireAdmin(); const file = f.get("file"); const name = str(f, "name", 40).replace(/[^a-zA-Z0-9 -]/g, "").trim(); if (!name || !(file instanceof File) || !file.size || file.size > 5e6) return done("/admin/theme", "Give the font a name and choose a file under 5 MB.", true);
  const b = Buffer.from(await file.arrayBuffer()); const sig = b.subarray(0, 4).toString("latin1"); const ext = sig === "wOF2" ? "woff2" : sig === "wOFF" ? "woff" : sig === "OTTO" ? "otf" : sig === "\0\x01\0\0" || sig === "true" ? "ttf" : ""; if (!ext) return done("/admin/theme", "That is not a font file (woff2, woff, ttf or otf).", true);
  if (BUILTIN[name] || fontNames().some((n) => n.toLowerCase() === name.toLowerCase())) return done("/admin/theme", "A font with that name exists already.", true); const out = crypto.randomBytes(10).toString("hex") + "." + ext; await fs.writeFile(path.join(/*turbopackIgnore: true*/ UPLOADS, out), b); db().prepare("insert into fonts(name,file) values(?,?)").run(name, out); done("/admin/theme", "Font added. You can choose it now.");
}
// Reads a {"key": "value"} file. Returns null when there is no file, or a message when the file is wrong.
async function readJson(f: FormData): Promise<Record<string, string> | string | null> {
  const file = f.get("json"); if (!(file instanceof File) || !file.size) return null; if (file.size > 2e6) return "The JSON file is larger than 2 MB.";
  let j: unknown; try { j = JSON.parse((await file.text()).replace(/^\uFEFF/, "")); } catch { return "That file is not correct JSON."; }
  if (!j || typeof j !== "object" || Array.isArray(j)) return 'The file must look like {"key": "value"}.';
  const known = new Set(allTexts().map((x) => x.key)); const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(j)) if (known.has(k)) { if (typeof v !== "string") return `The value of ${k} must be text.`; if (v.trim()) out[k] = v.trim().slice(0, 20000); }
  return Object.keys(out).length ? out : "No known keys with a value were found. Download a language first to get the right keys.";
}
function importTexts(code: string, j: Record<string, string>) { db().transaction(() => { for (const [k, v] of Object.entries(j)) db().prepare("insert or replace into texts values(?,?,?)").run(k, code, v); })(); }
export async function importLanguage(f: FormData) {
  await requireAdmin(); const l = languages().find((x) => x.code === str(f, "code")); if (!l) return; const back = f.has("group") ? `/admin/translations?lang=${l.code}&group=${str(f, "group") === "missing" ? "missing" : Number(str(f, "group")) || 0}` : "/admin/languages"; const j = await readJson(f);
  if (!j || typeof j === "string") return done(back, j || "Choose a JSON file.", true); importTexts(l.code, j); done(back, `${l.name}: ${Object.keys(j).length} texts imported`);
}
export async function saveLanguage(f: FormData) {
  await requireAdmin(); const isNew = f.get("new") === "1"; const code = str(f, "code", 10).toLowerCase(), back = "/admin/languages"; if (!/^[a-z]{2,3}(-[a-z0-9]{2,8})?$/.test(code)) done(back, "Use a short code like ur or ar.", true);
  const name = str(f, "name", 40); if (!name) done(back, "Enter the language name.", true); const dir = str(f, "dir") === "rtl" ? "rtl" : "ltr"; const font = (k: string) => fontNames().includes(str(f, k)) ? str(f, k) : null; const old = languages().find((l) => l.code === code);
  if (isNew) { if (old) done(back, "That language exists already.", true); const j = await readJson(f); if (typeof j === "string") return done(back, j, true); db().prepare("insert into languages values(?,?,?,0,0,?,?,(select max(sort)+1 from languages))").run(code, name, dir, font("heading"), font("body")); if (j) importTexts(code, j); done(j ? back : `/admin/translations?lang=${code}`, `Language added${j ? ` with ${Object.keys(j).length} texts` : ""}. It is off until you turn it on at 100%.`); }
  if (!old) return; const makeDef = f.get("is_default") === "on"; const enabled = makeDef || old.enabled ? 1 : 0;
  if (makeDef) { const p = progress(code); if (p.done < p.total) done(back, `${old.name} is not fully translated yet (${p.done} of ${p.total}), so it cannot be the default.`, true); }
  db().transaction(() => { if (makeDef) db().prepare("update languages set is_default=0").run(); db().prepare("update languages set name=?,dir=?,enabled=?,is_default=?,heading=?,body=? where code=?").run(name, dir, enabled, makeDef || old.is_default ? 1 : 0, font("heading"), font("body"), code); })(); done(back);
}
export async function toggleLanguage(f: FormData) {
  await requireAdmin(); const code = str(f, "code"), back = "/admin/languages"; const l = languages().find((x) => x.code === code); if (!l) return;
  if (l.enabled) { if (l.is_default) done(back, "The default language must stay on.", true); db().prepare("update languages set enabled=0 where code=?").run(code); return done(back, `${l.name} is off. Visitors no longer see it.`); }
  const p = progress(code); if (p.done < p.total) done(back, `${l.name} cannot be turned on yet: ${p.done} of ${p.total} texts are translated. It must be 100%.`, true);
  db().prepare("update languages set enabled=1 where code=?").run(code); done(back, `${l.name} is on. Visitors can choose it now.`);
}
export async function deleteLanguage(f: FormData) {
  await requireSuper("/admin/languages"); const code = str(f, "code"); const l = languages().find((x) => x.code === code); if (!l || l.is_default || code === "en") return done("/admin/languages", "English and the default language cannot be deleted. You can hide English.", true);
  db().transaction(() => { db().prepare("delete from texts where lang=?").run(code); db().prepare("delete from languages where code=?").run(code); })(); done("/admin/languages", "Deleted");
}
export async function saveTranslations(f: FormData) {
  await requireAdmin(); const lang = langOf(f); const group = str(f, "group") === "missing" ? "missing" : Number(str(f, "group")) || 0; db().transaction(() => { for (const [k, v] of f.entries()) if (k.startsWith("t:") && typeof v === "string" && /^t:(page|item|media)\.[\w.-]+$/.test(k)) { const key = k.slice(2); const m = key.match(/^page\.(\w+)\.(\w+)$/); saveText(key, lang, v.replace(/\r\n/g, "\n").trim().slice(0, 20000), m ? PAGES[m[1]]?.fields.find((x) => x.name === m[2])?.def : ""); } })(); done(`/admin/translations?lang=${lang}&group=${group}`);
}
// Status, courier details and a note. Customers see all of these on the tracking page.
// Where to go after saving an order: back to the list (with its search and filters) or to the order's own page.
const orderBack = (f: FormData) => { const b = str(f, "back", 1000); return /^\/admin\/orders(\/\d+)?(\?[^#]*)?$/.test(b) ? b : "/admin/orders"; };
export async function setOrder(f: FormData) {
  await requireAdmin(); const to = orderBack(f); const id = Number(str(f, "id")); const o = db().prepare("select status,history,ref,lines,courier,tracking,link,note from orders where id=?").get(id) as { status: string; history: string; ref: string; lines: string; courier: string | null; tracking: string | null; link: string | null; note: string | null } | undefined; if (!o) return done(to, "That order no longer exists.", true);
  // "quick": only the status changes (the dropdown on the orders list); courier, tracking and note stay as they are.
  const quick = !!str(f, "quick"); if (quick) for (const k of ["courier", "tracking", "link", "note"] as const) f.set(k, o[k] ?? "");
  const s = str(f, "status"); if (!isStatus(s)) return done(to, "Choose a status.", true); const link = str(f, "link", 500); if (link && !/^https?:\/\/\S+$/.test(link)) done(to, "The courier link must start with https://", true);
  const now = new Date().toISOString().slice(0, 19).replace("T", " "); const history = JSON.parse(o.history || "[]") as { status: string; at: string }[]; if (s !== o.status) history.push({ status: s, at: now });
  // Cancelling puts the bottles back in stock; un-cancelling takes them off again.
  const lines = JSON.parse(o.lines) as { id: number; qty: number; pack?: number }[]; const back = s === "cancelled" && o.status !== "cancelled" ? 1 : o.status === "cancelled" && s !== "cancelled" ? -1 : 0;
  const ok = db().transaction(() => { if (back && !moveStock(lines, back, back > 0 ? "cancel" : "uncancel", o.ref)) return false; db().prepare("update orders set status=?,courier=?,tracking=?,link=?,note=?,history=?,updated=? where id=?").run(s, str(f, "courier", 80), str(f, "tracking", 80), link, str(f, "note", 1000), JSON.stringify(history), now, id); return true; }).immediate();
  if (!ok) return done(to, `${o.ref}: there is not enough stock to bring this order back. Add stock to the product first.`, true);
  done(to, `${o.ref} saved${back > 0 ? ". Its bottles are back in stock" : back < 0 ? ". Its bottles were taken off the stock again" : ""}`);
}
// Payment of an order paid by transfer: you checked the screenshot. Each change is kept in the order's list of changes.
export async function setPayment(f: FormData) {
  await requireAdmin(); const back = orderBack(f); const id = Number(str(f, "id")); const s = str(f, "paystatus"); const o = db().prepare("select ref,paystatus,changes from orders where id=?").get(id) as { ref: string; paystatus: string; changes: string } | undefined;
  if (!o || !isPay(o.paystatus)) return done(back, "That order no longer exists.", true); if (!isPay(s)) return done(back, "Choose a payment status.", true); if (s === o.paystatus) return done(back, `${o.ref}: nothing changed.`);
  const now = new Date().toISOString().slice(0, 19).replace("T", " "); const changes = JSON.parse(o.changes || "[]"); changes.push({ at: now, field: "Payment", from: PAY_NAMES[o.paystatus], to: PAY_NAMES[s] });
  db().prepare("update orders set paystatus=?,changes=?,updated=? where id=?").run(s, JSON.stringify(changes), now, id);
  done(back, `${o.ref}: ${PAY_NAMES[s].toLowerCase()}.${s === "verified" || s === "unclear" || s === "missing" ? " Send the WhatsApp message to let the customer know." : ""}`);
}
export async function setMessage(f: FormData) { await requireAdmin(); db().prepare("update messages set done=1-done where id=?").run(Number(str(f, "id"))); done("/admin/messages"); }

// Customer details of an order. Every change is kept with its time and the old and new value.
const FIELDS: [string, string, number][] = [["fullName", "Name", 200], ["phone", "Phone", 40], ["email", "Email", 200], ["city", "City", 200], ["area", "Area", 100], ["address", "House no. and street", 400], ["landmark", "Famous place", 200], ["postalCode", "Postal code", 20], ["whatsapp", "WhatsApp", 40], ["adminNote", "Private note", 1000]];
export async function editOrder(f: FormData) {
  await requireAdmin(); const id = Number(str(f, "id")); const back = orderBack(f); const o = db().prepare("select * from orders where id=?").get(id) as Record<string, any> | undefined; if (!o) return done(back, "That order no longer exists.", true);
  const c = JSON.parse(o.customer); const next: Record<string, string> = {};
  for (const [k, , max] of FIELDS) next[k] = str(f, k, max);
  for (const k of ["fullName", "phone", "city"]) if (!next[k]) return done(back, `${o.ref}: ${FIELDS.find((x) => x[0] === k)![1]} cannot be empty.`, true);
  if (next.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.email)) return done(back, `${o.ref}: enter a correct email.`, true);
  const phone = phoneNumber(next.phone); if (!phone) return done(back, `${o.ref}: enter a mobile number like 0300 1234567, or a foreign number starting with +.`, true); next.phone = pretty(phone);
  if (next.whatsapp) { const wa = phoneNumber(next.whatsapp); if (!wa) return done(back, `${o.ref}: WhatsApp: enter a mobile number like 0300 1234567, or a foreign number starting with +.`, true); next.whatsapp = pretty(wa); } else if (c.whatsapp) next.whatsapp = next.phone; // empty: messages go to the phone number
  const now = new Date().toISOString().slice(0, 19).replace("T", " "); const changes = JSON.parse(o.changes || "[]") as { at: string; field: string; from: string; to: string }[];
  for (const [k, label] of FIELDS) if ((c[k] ?? "") !== next[k]) changes.push({ at: now, field: label, from: String(c[k] ?? ""), to: next[k] });
  let shipping = o.shipping as number | null, total = o.total as number | null, msg = `${o.ref} saved`;
  if (next.city !== (c.city ?? "")) { const after = o.subtotal === null ? null : o.subtotal - (o.discount ?? 0); const fee = feeFor(next.city, after, (JSON.parse(o.lines) as { qty: number; pack?: number }[]).reduce((a, l) => a + l.qty * (l.pack ?? 1), 0)); const $ = (n: number | null) => money(n, defaultLang().code) ?? "to be confirmed";
    if (f.get("recalc") === "on") { if (fee !== shipping) changes.push({ at: now, field: "Shipping", from: $(shipping), to: $(fee) }); shipping = fee; total = after === null || fee === null ? null : after + fee; msg += `. Shipping is now ${$(fee)}.`; }
    else msg += `. Shipping kept at ${$(shipping)}; for ${next.city} it would be ${$(fee)}.`; }
  if (changes.length === JSON.parse(o.changes || "[]").length) return done(back, `${o.ref}: nothing changed.`);
  db().prepare("update orders set customer=?,shipping=?,total=?,changes=?,updated=? where id=?").run(JSON.stringify({ ...c, ...next }), shipping, total, JSON.stringify(changes), now, id); done(back, msg);
}
// Stock page: add to or set the stock of many products at once, and their warning numbers. Adding uses the latest number, so orders placed meanwhile are kept.
export async function saveStock(f: FormData) {
  await requireAdmin(); const back = `/admin/stock${str(f, "show") ? `?show=${encodeURIComponent(str(f, "show"))}` : ""}`;
  const whole = (k: string, label: string, neg = false) => { const v = str(f, k, 20); if (!v) return null; const n = Number(v); if (!Number.isInteger(n) || (!neg && n < 0) || Math.abs(n) > 1000000) done(back, `${label}: enter a whole number${neg ? ", like 20 or -2" : ", 0 or more"}.`, true); return n; };
  const picked = new Set(f.getAll("pick").map(String)); const addAll = whole("addAll", "Add to ticked products", true), setAll = whole("setAll", "Set ticked products to");
  if ((addAll !== null || setAll !== null) && !picked.size) done(back, "Tick the products to change first, or use the boxes on each row.", true);
  const ids = [...f.keys()].filter((k) => k.startsWith("was:")).map((k) => Number(k.slice(4))).filter(Number.isInteger);
  const names = new Map(items("product", defaultLang().code, true).map((p) => [p.id, p.t("name")]));
  const plan = ids.map((id) => { const p = picked.has(String(id)); const name = names.get(id) ?? `product ${id}`;
    return { id, set: whole(`set:${id}`, `Set to (${name})`) ?? (p ? setAll : null), add: (whole(`add:${id}`, `Add (${name})`, true) ?? 0) + (p ? addAll ?? 0 : 0), low: str(f, `low:${id}`, 20), lowWas: str(f, `lowWas:${id}`, 20), bulk: p && (addAll !== null || setAll !== null) }; });
  for (const x of plan) if (x.low && (!Number.isInteger(Number(x.low)) || Number(x.low) < 0)) done(back, "Warn at: enter a whole number, 0 or more.", true);
  let n = 0;
  db().transaction(() => { for (const x of plan) {
    const r = db().prepare("select data from items where id=? and type='product'").get(x.id) as { data: string } | undefined; if (!r) continue; const d = JSON.parse(r.data); const now = stockOf(d);
    if (x.low !== x.lowWas) { db().prepare("update items set data=? where id=?").run(JSON.stringify({ ...d, lowStock: x.low === "" ? null : Number(x.low) }), x.id); n++; }
    if (x.set === null && !x.add) continue; const next = Math.max(0, (x.set ?? now ?? 0) + x.add); if (next !== now) { writeStock(x.id, next, x.bulk ? "bulk" : "edit"); n++; }
  } }).immediate();
  done(back, n ? "Stock saved." : "Nothing was changed.");
}
