import type { Database } from "better-sqlite3";
// Checkout fields: the new and reworded texts in every language the site already has (English comes from lib/schema.ts),
// and the WhatsApp number and address in the order messages. Runs once, so later edits in admin stay.
const NEW: Record<string, Record<string, string>> = {
  en: {},
  ur: { noHouse: "میرے پاس گھر کا نمبر نہیں ہے", landmark: "قریبی ڈاک خانہ یا مشہور جگہ", landmarkHint: "مثلاً مرکزی ڈاک خانہ، جامع مسجد، سرکاری اسکول", optional: "(اختیاری)", pickOne: "ایک منتخب کریں", yes: "ہاں" },
  ar: { noHouse: "ليس لدي رقم منزل", landmark: "أقرب مكتب بريد أو مكان معروف", landmarkHint: "مثل: مكتب البريد الرئيسي، المسجد الجامع، المدرسة الحكومية", optional: "(اختياري)", pickOne: "اختر واحدًا", yes: "نعم" },
  es: { noHouse: "No tengo número de casa", landmark: "Oficina de correos o lugar conocido más cercano", landmarkHint: "p. ej. oficina de correos principal, mezquita, escuela pública", optional: "(opcional)", pickOne: "Elige una opción", yes: "Sí" },
  nl: { noHouse: "Ik heb geen huisnummer", landmark: "Dichtstbijzijnde postkantoor of bekende plek", landmarkHint: "bijv. hoofdpostkantoor, moskee, openbare school", optional: "(optioneel)", pickOne: "Kies een optie", yes: "Ja" },
  fa: { noHouse: "پلاک خانه ندارم", landmark: "نزدیک‌ترین اداره پست یا مکان معروف", landmarkHint: "مثلاً اداره پست مرکزی، مسجد جامع، مدرسه دولتی", optional: "(اختیاری)", pickOne: "یک مورد را انتخاب کنید", yes: "بله" },
};
// Texts that already existed and now say something else, so the old wording is replaced.
const REWORDED: Record<string, Record<string, string>> = {
  en: { waSame: "Same as my mobile number", street: "House no. + street/mohalla" },
  ur: { waSame: "وہی جو میرا موبائل نمبر ہے", street: "گھر نمبر + گلی/محلہ" },
  ar: { waSame: "نفس رقم هاتفي المحمول", street: "رقم المنزل + الشارع/الحي" },
  es: { waSame: "El mismo que mi número de móvil", street: "N.º de casa + calle/barrio" },
  nl: { waSame: "Hetzelfde als mijn mobiele nummer", street: "Huisnummer + straat/wijk" },
  fa: { waSame: "همان شماره موبایل من", street: "پلاک خانه + خیابان/محله" },
};
// {delivery} goes right after the line with the total (or at the end), and after the details of a status update.
export function withDelivery(msg: string, after: string) {
  if (!msg || msg.includes("{delivery}")) return msg;
  const all = msg.split("\n"), i = all.findIndex((l) => l.includes(after)); if (i < 0) return `${msg}\n\n{delivery}`;
  all.splice(i + 1, 0, "", "{delivery}"); return all.join("\n");
}
export function upgradeCheckout(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.checkout'").get()) return;
  const fill = db.prepare("insert into texts(key,lang,value) values(?,?,?) on conflict(key,lang) do update set value=excluded.value where texts.value=''"), put = db.prepare("insert or replace into texts(key,lang,value) values(?,?,?)");
  for (const { code } of db.prepare("select code from languages").all() as { code: string }[]) {
    for (const [k, v] of Object.entries(NEW[code] ?? {})) fill.run(`page.ui.${k}`, code, v);
    for (const [k, v] of Object.entries(REWORDED[code] ?? {})) put.run(`page.ui.${k}`, code, v);
  }
  for (const [k, after] of [["msgPlaced", "{total}"], ["msgUpdate", "{details}"]]) for (const r of db.prepare("select lang,value from texts where key=?").all(`page.whatsapp.${k}`) as { lang: string; value: string }[]) if (r.value) put.run(`page.whatsapp.${k}`, r.lang, withDelivery(r.value, after));
  db.prepare("insert or replace into settings(key,value) values('seeded.checkout','1')").run();
}
