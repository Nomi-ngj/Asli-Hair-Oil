"use server";
import crypto from "node:crypto"; import fs from "node:fs/promises"; import path from "node:path"; import sharp from "sharp";
import { redirect } from "next/navigation"; import { revalidatePath } from "next/cache";
import { db, UPLOADS } from "@/lib/db"; import { checkPassword, endSession, hasAdmin, hashPassword, requireAdmin, startSession } from "@/lib/auth";
import { defaultLang, languages, text, type Media } from "@/lib/content"; import { ITEM_TYPES, PAGES } from "@/lib/schema"; import { COLORS, HEX } from "@/lib/theme-defaults"; import { fontNames } from "@/lib/theme"; import { BUILTIN } from "@/lib/fonts"; import { areas, cities, ship } from "@/lib/shipping"; import { limited } from "@/lib/limit"; import { allTexts, progress } from "@/lib/admin-view";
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
  await requireAdmin(); const page = str(f, "page"); if (!PAGES[page]) return; const lang = langOf(f);
  db().transaction(() => { for (const x of PAGES[page].fields) { const k = `page.${page}.${x.name}`; if (!f.has(x.name)) continue; const v = str(f, x.name);
    if (x.i18n) saveText(k, lang, v, x.def); else if (x.kind === "image") { const m = mediaId(v); if (m) setting(k, String(m)); } else if (x.kind === "number") setting(k, num(v) === null ? "" : String(num(v))); else setting(k, v); } })();
  done(`/admin/pages/${page}?lang=${lang}`);
}
export async function saveSeo(f: FormData) {
  await requireAdmin(); const back = "/admin/seo"; let url = str(f, "url", 200).replace(/\/+$/, ""); if (url) { try { const u = new URL(url); if (!/^https?:$/.test(u.protocol) || u.pathname !== "/" || u.search || u.hash) throw 0; url = u.origin; } catch { return done(back, "The address must look like https://your-domain.com", true); } }
  const code = (k: string) => { const v = str(f, k, 300); return (v.match(/content=["']([^"']+)/)?.[1] ?? v).replace(/[^\w.=-]/g, ""); };
  setting("seo", JSON.stringify({ url, google: code("google"), bing: code("bing"), index: f.get("index") === "on" })); done(back);
}
const badShip = (m: string) => done("/admin/shipping", m, true);
export async function saveShipping(f: FormData) {
  await requireAdmin(); const from = str(f, "from"); if (from && !cities().some((c) => c.name === from)) badShip("Choose a city from the list.");
  const kms = f.getAll("km").map((v) => String(v).trim()), fees = f.getAll("fee").map((v) => String(v).trim()); const bands: { km: number; fee: number }[] = [];
  kms.forEach((k, i) => { const fee = fees[i] ?? ""; if (!k && !fee) return; const a = num(k), b = num(fee); if (a === null || b === null) return badShip("Each row needs both a distance and a fee."); bands.push({ km: a, fee: b }); });
  if (new Set(bands.map((b) => b.km)).size !== bands.length) badShip("Two rows have the same distance.");
  for (const k of ["beyond", "freeFrom"]) if (str(f, k) && num(str(f, k)) === null) badShip("Enter numbers of 0 or more.");
  setting("shipping", JSON.stringify({ from, address: str(f, "address", 300), bands: bands.sort((a, b) => a.km - b.km), beyond: num(str(f, "beyond")), freeFrom: num(str(f, "freeFrom")) })); done("/admin/shipping");
}
export async function addCity(f: FormData) {
  await requireAdmin(); const name = str(f, "name", 60), a = str(f, "lat"), b = str(f, "lng"), lat = Number(a), lng = Number(b); const list = cities();
  if (!name || !a || !b || !(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) badShip("Enter a name, a latitude and a longitude."); if (name === "__other" || list.some((c) => c.name.toLowerCase() === name.toLowerCase())) badShip("That city is already in the list.");
  setting("cities", JSON.stringify([...list, { name, lat, lng }])); done("/admin/shipping", `${name} added`);
}
export async function saveAreas(f: FormData) {
  await requireAdmin(); const city = str(f, "city"); if (!cities().some((c) => c.name === city)) badShip("Choose a city from the list.");
  const seen = new Set<string>(); const list = str(f, "areas").split("\n").map((x) => x.trim().slice(0, 100)).filter((x) => x && x !== "__other" && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase())).sort((a, b) => a.localeCompare(b));
  setting("areas", JSON.stringify({ ...areas(), [city]: list })); done(`/admin/shipping?city=${encodeURIComponent(city)}`, `Areas of ${city} saved`);
}
export async function removeCity(f: FormData) {
  await requireAdmin(); const name = str(f, "name"); if (name === ship().from) badShip("You ship from this city. Choose another one first.");
  setting("cities", JSON.stringify(cities().filter((c) => c.name !== name))); done("/admin/shipping", `${name} removed`);
}
export async function saveItem(f: FormData) {
  await requireAdmin(); const type = str(f, "type"), T = ITEM_TYPES[type]; if (!T) return; const lang = langOf(f); let id = Number(str(f, "id")) || 0; const back = `/admin/items/${type}/${id || "new"}`;
  const old = id ? (db().prepare("select data from items where id=? and type=?").get(id, type) as { data: string } | undefined) : undefined; if (id && !old) return done(`/admin/items/${type}`, "That item no longer exists.", true);
  const data: Record<string, unknown> = old ? JSON.parse(old.data) : {};
  for (const x of T.fields) if (!x.i18n) { const v = str(f, x.name);
    if (x.kind === "bool") data[x.name] = f.get(x.name) === "on"; else if (x.kind === "number") { if (v && num(v) === null) done(back, `${x.label}: enter a number, 0 or more.`, true); data[x.name] = num(v); }
    else if (x.kind === "image") data[x.name] = mediaId(v); else if (x.kind === "images") data[x.name] = v.split(",").map(mediaId).filter(Boolean); else if (x.name === "category") data[x.name] = Number(v);
    else if (x.kind === "url") { if (v && !/^https?:\/\/\S+$/.test(v)) done(back, "The link must start with https://", true); data[x.name] = v; } else if (x.name === "slug") { const s = v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); if (!s) done(back, "Enter a web address name with English letters.", true); if ((db().prepare("select id,data from items where type=? and id!=?").all(type, id) as { data: string }[]).some((r) => JSON.parse(r.data).slug === s)) done(back, "That web address name is already used.", true); data[x.name] = s; } else data[x.name] = v; }
  if (!id && !str(f, T.title)) done(back, `${T.fields.find((x) => x.name === T.title)!.label} cannot be empty.`, true);
  db().transaction(() => {
    if (id) db().prepare("update items set data=?,published=? where id=?").run(JSON.stringify(data), f.get("published") === "on" ? 1 : 0, id);
    else id = Number(db().prepare("insert into items(type,sort,published,data) values(?,(select coalesce(max(sort),-1)+1 from items where type=?),?,?)").run(type, type, f.get("published") === "on" ? 1 : 0, JSON.stringify(data)).lastInsertRowid);
    for (const x of T.fields) if (x.i18n && f.has(x.name)) saveText(`item.${id}.${x.name}`, lang, str(f, x.name));
    if (type === "product" && data.featured) for (const r of db().prepare("select id,data from items where type='product' and id!=?").all(id) as { id: number; data: string }[]) db().prepare("update items set data=? where id=?").run(JSON.stringify({ ...JSON.parse(r.data), featured: false }), r.id);
  })();
  done(`/admin/items/${type}/${id}?lang=${lang}`);
}
export async function moveItem(f: FormData) {
  await requireAdmin(); const type = str(f, "type"), id = Number(str(f, "id")); const ids = (db().prepare("select id from items where type=? order by sort,id").all(type) as { id: number }[]).map((r) => r.id);
  const i = ids.indexOf(id), j = i + (str(f, "dir") === "up" ? -1 : 1); if (i >= 0 && j >= 0 && j < ids.length) { [ids[i], ids[j]] = [ids[j], ids[i]]; db().transaction(() => ids.forEach((x, n) => db().prepare("update items set sort=? where id=?").run(n, x)))(); } done(`/admin/items/${type}`, "Order saved");
}
export async function deleteItem(f: FormData) {
  await requireAdmin(); const type = str(f, "type"), id = Number(str(f, "id"));
  if (type === "category" && (db().prepare("select data from items where type='ingredient'").all() as { data: string }[]).some((r) => Number(JSON.parse(r.data).category) === id)) done(`/admin/items/${type}`, "Move or delete the ingredients in this category first.", true);
  db().transaction(() => { if (db().prepare("delete from items where id=? and type=?").run(id, type).changes) db().prepare("delete from texts where key like ?").run(`item.${id}.%`); })(); done(`/admin/items/${type}`, "Deleted");
}
async function storeImage(file: FormDataEntryValue | null): Promise<string | null> {
  if (!(file instanceof File) || !file.size || file.size > 10 * 1024 * 1024) return null;
  try { const input = Buffer.from(await file.arrayBuffer()); const meta = await sharp(input, { limitInputPixels: 60e6 }).metadata(); if (!["jpeg", "png", "webp", "avif", "heif", "gif"].includes(meta.format ?? "")) return null;
    const name = crypto.randomBytes(10).toString("hex") + ".webp"; await sharp(input, { limitInputPixels: 60e6 }).rotate().resize(2400, 2400, { fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toFile(path.join(UPLOADS, name)); return name; } catch { return null; }
}
const BADIMG = "That picture could not be used. Choose a JPG, PNG, WebP or AVIF under 10 MB.";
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
  await requireAdmin(); const m = db().prepare("select * from media where id=?").get(Number(str(f, "id"))) as Media | undefined; if (!m || m.default_file) return;
  const used = (db().prepare("select data from items").all() as { data: string }[]).some((r) => { const d = JSON.parse(r.data); return d.image === m.id || d.homeImage === m.id || d.images?.includes(m.id); }) || (db().prepare("select value from settings where key like 'page.%Image%' or key like 'page.%image%'").all() as { value: string }[]).some((s) => s.value === String(m.id));
  if (used) done("/admin/media", "This picture is in use. Choose another picture there first.", true); db().prepare("delete from media where id=?").run(m.id); db().prepare("delete from texts where key like ?").run(`media.${m.id}.%`); await drop(m.file); done("/admin/media", "Deleted");
}
export async function saveTheme(f: FormData) {
  await requireAdmin(); const colors: Record<string, string> = {}; for (const c of COLORS) { const v = str(f, "c-" + c.key); if (!HEX.test(v)) done("/admin/theme", `${c.label}: use a colour like #10291F`, true); colors[c.key] = v; }
  const names = fontNames(); const fonts: Record<string, string> = {}; for (const k of ["heading", "body", "mono"]) { const v = str(f, "f-" + k); if (names.includes(v)) fonts[k] = v; }
  const scale = Math.min(130, Math.max(85, Number(str(f, "scale")) || 100)); setting("theme", JSON.stringify({ colors, fonts, scale })); done("/admin/theme", "Theme saved. The site uses it now.");
}
export async function resetTheme() { await requireAdmin(); db().prepare("delete from settings where key='theme'").run(); done("/admin/theme", "Design defaults are back"); }
export async function addFont(f: FormData) {
  await requireAdmin(); const file = f.get("file"); const name = str(f, "name", 40).replace(/[^a-zA-Z0-9 -]/g, "").trim(); if (!name || !(file instanceof File) || !file.size || file.size > 5e6) return done("/admin/theme", "Give the font a name and choose a file under 5 MB.", true);
  const b = Buffer.from(await file.arrayBuffer()); const sig = b.subarray(0, 4).toString("latin1"); const ext = sig === "wOF2" ? "woff2" : sig === "wOFF" ? "woff" : sig === "OTTO" ? "otf" : sig === "\0\x01\0\0" || sig === "true" ? "ttf" : ""; if (!ext) return done("/admin/theme", "That is not a font file (woff2, woff, ttf or otf).", true);
  if (BUILTIN[name] || fontNames().some((n) => n.toLowerCase() === name.toLowerCase())) return done("/admin/theme", "A font with that name exists already.", true); const out = crypto.randomBytes(10).toString("hex") + "." + ext; await fs.writeFile(path.join(UPLOADS, out), b); db().prepare("insert into fonts(name,file) values(?,?)").run(name, out); done("/admin/theme", "Font added. You can choose it now.");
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
  await requireAdmin(); const l = languages().find((x) => x.code === str(f, "code")); if (!l) return; const back = f.has("group") ? `/admin/translations?lang=${l.code}&group=${Number(str(f, "group")) || 0}` : "/admin/languages"; const j = await readJson(f);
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
  await requireAdmin(); const code = str(f, "code"); const l = languages().find((x) => x.code === code); if (!l || l.is_default || code === "en") return done("/admin/languages", "English and the default language cannot be deleted. You can hide English.", true);
  db().transaction(() => { db().prepare("delete from texts where lang=?").run(code); db().prepare("delete from languages where code=?").run(code); })(); done("/admin/languages", "Deleted");
}
export async function saveTranslations(f: FormData) {
  await requireAdmin(); const lang = langOf(f); const group = str(f, "group"); db().transaction(() => { for (const [k, v] of f.entries()) if (k.startsWith("t:") && typeof v === "string" && /^t:(page|item|media)\.[\w.-]+$/.test(k)) { const key = k.slice(2); const m = key.match(/^page\.(\w+)\.(\w+)$/); saveText(key, lang, v.replace(/\r\n/g, "\n").trim().slice(0, 20000), m ? PAGES[m[1]]?.fields.find((x) => x.name === m[2])?.def : ""); } })(); done(`/admin/translations?lang=${lang}&group=${group}`);
}
export async function setOrder(f: FormData) { await requireAdmin(); const s = str(f, "status"); if (["new", "confirmed", "sent", "done", "cancelled"].includes(s)) db().prepare("update orders set status=? where id=?").run(s, Number(str(f, "id"))); done("/admin/orders"); }
export async function setMessage(f: FormData) { await requireAdmin(); db().prepare("update messages set done=1-done where id=?").run(Number(str(f, "id"))); done("/admin/messages"); }
