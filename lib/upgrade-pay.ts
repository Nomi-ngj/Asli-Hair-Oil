import type { Database } from "better-sqlite3";
// Pay by transfer with a screenshot: payment screenshots and their status on orders, the customer's WhatsApp number,
// your Easypaisa, JazzCash and Meezan Bank details as payment methods, and the new texts in every language the site
// already has (English comes from lib/schema.ts). Runs once; texts are never replaced if they already exist.
const NAMES: Record<string, Record<string, string>> = {
  easypaisa: { en: "Easypaisa", ur: "ایزی پیسہ", ar: "إيزي بيسه", es: "Easypaisa" },
  jazzcash: { en: "JazzCash", ur: "جاز کیش", ar: "جاز كاش", es: "JazzCash" },
  bank: { en: "Bank Transfer", ur: "بینک ٹرانسفر", ar: "تحويل بنكي", es: "Transferencia bancaria" },
};
const WALLET = "03458942580";
const MEEZAN = { bank: "Meezan Bank", title: "", account: "", iban: "PK64MEZN0099530102308868" };
export const PAY_TEXTS: Record<string, Record<string, string>> = {
  ur: {
    "page.ui.waSame": "میرا واٹس ایپ نمبر یہی فون نمبر ہے", "page.ui.waNumber": "واٹس ایپ نمبر",
    "page.ui.payTo": "نیچے دیے گئے اکاؤنٹ میں {amount} بھیجیں، پھر ادائیگی کا اسکرین شاٹ اپ لوڈ کریں۔", "page.ui.payBank": "بینک یا والیٹ", "page.ui.payTitle": "اکاؤنٹ ٹائٹل", "page.ui.payAccount": "اکاؤنٹ نمبر", "page.ui.payIban": "IBAN",
    "page.ui.copy": "کاپی کریں", "page.ui.copied": "کاپی ہو گیا", "page.ui.payShot": "ادائیگی کا اسکرین شاٹ", "page.ui.payShotHelp": "اپنی بینک یا والیٹ ایپ سے ادائیگی کا اسکرین شاٹ۔ JPG، PNG یا WebP، 10 MB سے کم۔",
    "page.ui.payShotBad": "یہ تصویر استعمال نہیں ہو سکی۔ براہ کرم 10 MB سے کم JPG، PNG یا WebP اسکرین شاٹ اپ لوڈ کریں۔", "page.ui.payShotAdded": "اسکرین شاٹ لگا دیا گیا", "page.ui.payCheck": "ہم آپ کی ادائیگی چیک کر کے واٹس ایپ پر آپ کے آرڈر کی تصدیق کریں گے۔",
    "page.track.payLabel": "ادائیگی", "page.track.payPending": "ہم آپ کی ادائیگی کا اسکرین شاٹ چیک کر رہے ہیں۔", "page.track.payVerified": "ادائیگی موصول ہو گئی۔ شکریہ!",
    "page.track.payUnclear": "ہم آپ کی ادائیگی کے اسکرین شاٹ کی تصدیق نہیں کر سکے۔ براہ کرم ادائیگی کا واضح اسکرین شاٹ اپ لوڈ کریں۔", "page.track.payMissing": "ہمیں ابھی تک آپ کی ادائیگی موصول نہیں ہوئی۔ براہ کرم ٹرانسفر چیک کریں اور نیا اسکرین شاٹ اپ لوڈ کریں۔",
    "page.track.payUpload": "نیا اسکرین شاٹ اپ لوڈ کریں", "page.track.payUploaded": "شکریہ۔ ہم آپ کا نیا اسکرین شاٹ چیک کریں گے۔",
    "page.whatsapp.msgPayOk": "السلام علیکم {name}! ہمیں آپ کے {brand} آرڈر *{order}* کی ادائیگی *{total}* موصول ہو گئی ہے۔ شکریہ! اب ہم آپ کا آرڈر تیار کر رہے ہیں۔\n\nاپنا آرڈر یہاں ٹریک کریں: {link}",
    "page.whatsapp.msgPayUnclear": "السلام علیکم {name}! ہم آپ کے {brand} آرڈر *{order}* ({total}) کی ادائیگی کے اسکرین شاٹ کی تصدیق نہیں کر سکے۔ ہو سکتا ہے وہ واضح نہ ہو، یا ہمیں ملنے والی کسی ادائیگی سے میل نہ کھاتا ہو۔\n\nبراہ کرم یہیں ادائیگی کا واضح اسکرین شاٹ اور ٹرانزیکشن آئی ڈی بھیجیں، یا یہاں نیا اسکرین شاٹ اپ لوڈ کریں: {link}",
    "page.whatsapp.msgPayMissing": "السلام علیکم {name}! ہمیں ابھی تک آپ کے {brand} آرڈر *{order}* کی ادائیگی *{total}* موصول نہیں ہوئی۔ براہ کرم چیک کریں کہ رقم صحیح اکاؤنٹ میں گئی ہے۔\n\nاگر آپ ادائیگی کر چکے ہیں تو یہیں اسکرین شاٹ اور ٹرانزیکشن آئی ڈی بھیجیں، یا یہاں نیا اسکرین شاٹ اپ لوڈ کریں: {link}",
  },
  ar: {
    "page.ui.waSame": "رقم واتساب الخاص بي هو نفس رقم الهاتف هذا", "page.ui.waNumber": "رقم واتساب",
    "page.ui.payTo": "أرسل {amount} إلى الحساب أدناه، ثم ارفع لقطة شاشة للدفع.", "page.ui.payBank": "البنك أو المحفظة", "page.ui.payTitle": "اسم صاحب الحساب", "page.ui.payAccount": "رقم الحساب", "page.ui.payIban": "رقم الآيبان (IBAN)",
    "page.ui.copy": "نسخ", "page.ui.copied": "تم النسخ", "page.ui.payShot": "لقطة شاشة الدفع", "page.ui.payShotHelp": "لقطة شاشة للدفع من تطبيق البنك أو المحفظة. بصيغة JPG أو PNG أو WebP، وأقل من 10 ميغابايت.",
    "page.ui.payShotBad": "تعذّر استخدام هذه الصورة. يرجى رفع لقطة شاشة بصيغة JPG أو PNG أو WebP أقل من 10 ميغابايت.", "page.ui.payShotAdded": "تم إرفاق لقطة الشاشة", "page.ui.payCheck": "سنتحقق من دفعتك ونؤكد طلبك عبر واتساب.",
    "page.track.payLabel": "الدفع", "page.track.payPending": "نحن نتحقق من لقطة شاشة الدفع الخاصة بك.", "page.track.payVerified": "تم استلام الدفع. شكرًا لك!",
    "page.track.payUnclear": "لم نتمكن من التحقق من لقطة شاشة الدفع. يرجى رفع لقطة شاشة واضحة للدفع.", "page.track.payMissing": "لم نستلم دفعتك بعد. يرجى التحقق من التحويل ورفع لقطة شاشة جديدة.",
    "page.track.payUpload": "ارفع لقطة شاشة جديدة", "page.track.payUploaded": "شكرًا لك. سنتحقق من لقطة الشاشة الجديدة.",
    "page.whatsapp.msgPayOk": "السلام عليكم {name}! استلمنا دفعتك بقيمة *{total}* لطلبك *{order}* من {brand}. شكرًا لك! نحن الآن نجهّز طلبك.\n\nتتبّع طلبك: {link}",
    "page.whatsapp.msgPayUnclear": "السلام عليكم {name}! لم نتمكن من التحقق من لقطة شاشة الدفع لطلبك *{order}* من {brand} ({total}). قد تكون غير واضحة، أو لا تطابق أي دفعة استلمناها.\n\nيرجى إرسال لقطة شاشة واضحة للدفع مع رقم العملية هنا، أو رفع لقطة شاشة جديدة من هنا: {link}",
    "page.whatsapp.msgPayMissing": "السلام عليكم {name}! لم نستلم بعد دفعتك بقيمة *{total}* لطلبك *{order}* من {brand}. يرجى التأكد من أن التحويل وصل إلى الحساب الصحيح.\n\nإذا كنت قد دفعت بالفعل، أرسل لقطة الشاشة ورقم العملية هنا، أو ارفع لقطة شاشة جديدة من هنا: {link}",
  },
  es: {
    "page.ui.waSame": "Mi número de WhatsApp es el mismo que este teléfono", "page.ui.waNumber": "Número de WhatsApp",
    "page.ui.payTo": "Envía {amount} a la cuenta de abajo y luego sube una captura de pantalla del pago.", "page.ui.payBank": "Banco o billetera", "page.ui.payTitle": "Titular de la cuenta", "page.ui.payAccount": "Número de cuenta", "page.ui.payIban": "IBAN",
    "page.ui.copy": "Copiar", "page.ui.copied": "Copiado", "page.ui.payShot": "Captura del pago", "page.ui.payShotHelp": "Una captura del pago desde la app de tu banco o billetera. JPG, PNG o WebP, de menos de 10 MB.",
    "page.ui.payShotBad": "No se pudo usar esa imagen. Sube una captura JPG, PNG o WebP de menos de 10 MB.", "page.ui.payShotAdded": "Captura adjunta", "page.ui.payCheck": "Revisaremos tu pago y confirmaremos tu pedido por WhatsApp.",
    "page.track.payLabel": "Pago", "page.track.payPending": "Estamos revisando la captura de tu pago.", "page.track.payVerified": "Pago recibido. ¡Gracias!",
    "page.track.payUnclear": "No pudimos verificar la captura de tu pago. Sube una captura clara del pago.", "page.track.payMissing": "Todavía no hemos recibido tu pago. Revisa la transferencia y sube una nueva captura.",
    "page.track.payUpload": "Subir una nueva captura", "page.track.payUploaded": "Gracias. Revisaremos tu nueva captura.",
    "page.whatsapp.msgPayOk": "¡Hola, {name}! Hemos recibido tu pago de *{total}* por tu pedido de {brand} *{order}*. ¡Gracias! Ya estamos preparando tu pedido.\n\nSigue tu pedido: {link}",
    "page.whatsapp.msgPayUnclear": "¡Hola, {name}! No pudimos verificar la captura del pago de tu pedido de {brand} *{order}* ({total}). Puede que no se vea bien o que no coincida con ningún pago recibido.\n\nResponde aquí con una captura clara del pago y su número de transacción, o sube una nueva captura aquí: {link}",
    "page.whatsapp.msgPayMissing": "¡Hola, {name}! Todavía no hemos recibido tu pago de *{total}* por tu pedido de {brand} *{order}*. Comprueba que la transferencia se hizo a la cuenta correcta.\n\nSi ya pagaste, responde aquí con la captura y el número de transacción, o sube una nueva captura aquí: {link}",
  },
};
export function upgradePay(db: Database) {
  const cols = (db.prepare("pragma table_info(orders)").all() as { name: string }[]).map((c) => c.name);
  if (!cols.includes("proofs")) db.exec("alter table orders add column proofs text not null default '[]'");
  if (!cols.includes("paystatus")) db.exec("alter table orders add column paystatus text not null default ''");
  if (db.prepare("select 1 from settings where key='seeded.pay'").get()) return;
  const langs = (db.prepare("select code from languages").all() as { code: string }[]).map((l) => l.code);
  const nameOf = (id: number) => String(db.prepare("select value from texts where key=? and lang='en'").pluck().get(`item.${id}.name`) ?? "");
  const rows = db.prepare("select id,sort,data from items where type='payment' order by sort,id").all() as { id: number; sort: number; data: string }[];
  const put = db.prepare("update items set data=? where id=?"); const cod: number[] = [], banks: number[] = []; const has = new Set<string>();
  for (const r of rows) {
    const d = JSON.parse(r.data), n = nameOf(r.id);
    const wallet = ["easypaisa", "jazzcash"].find((k) => n.toLowerCase().replace(/\s/g, "").includes(k)); if (wallet) has.add(wallet);
    if (d.format) { (d.format === "manual" ? banks : cod).push(r.id); continue; }
    if (wallet) { put.run(JSON.stringify({ ...d, format: "manual", bank: NAMES[wallet].en, title: "", account: WALLET, iban: "" }), r.id); banks.unshift(r.id); continue; }
    if (/bank|transfer/i.test(n)) { put.run(JSON.stringify({ ...d, format: "manual", ...MEEZAN }), r.id); banks.push(r.id); has.add("bank"); }
    else { put.run(JSON.stringify({ ...d, format: "cod" }), r.id); cod.push(r.id); }
  }
  const add = (k: string, d: Record<string, unknown>) => { const id = Number(db.prepare("insert into items(type,sort,published,data) values('payment',0,1,?)").run(JSON.stringify(d)).lastInsertRowid); for (const l of langs) if (NAMES[k][l]) db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)").run(`item.${id}.name`, l, NAMES[k][l]); return id; };
  const wallets = (["easypaisa", "jazzcash"] as const).filter((k) => !has.has(k)).map((k) => add(k, { format: "manual", bank: NAMES[k].en, title: "", account: WALLET, iban: "" }));
  if (!has.has("bank")) banks.push(add("bank", { format: "manual", ...MEEZAN }));
  // on delivery first, then the wallets, then bank accounts
  [...cod, ...wallets, ...banks].forEach((id, i) => db.prepare("update items set sort=? where id=?").run(i, id));
  const text = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)");
  for (const l of langs) for (const [k, v] of Object.entries(PAY_TEXTS[l] ?? {})) text.run(k, l, v);
  db.prepare("insert into settings values('seeded.pay','1')").run();
}
