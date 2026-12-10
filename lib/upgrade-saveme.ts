import type { Database } from "better-sqlite3";
// The "Save my details for my next order" box at checkout, in every language the site already has
// (English comes from lib/schema.ts). Runs once; texts are never replaced if they already have a value.
export const SAVEME_TEXTS: Record<string, Record<string, string>> = {
  ur: { "page.ui.saveMe": "اگلے آرڈر کے لیے میری تفصیلات محفوظ کریں", "page.ui.saveMeHelp": "آپ کا نام، نمبر اور پتہ صرف اسی ڈیوائس پر محفوظ رہتا ہے، تاکہ اگلی بار فارم خود بخود بھر جائے۔" },
  ar: { "page.ui.saveMe": "احفظ بياناتي لطلبي القادم", "page.ui.saveMeHelp": "يُحفظ اسمك ورقمك وعنوانك على هذا الجهاز فقط، حتى يُملأ النموذج تلقائيًا في المرة القادمة." },
  es: { "page.ui.saveMe": "Guardar mis datos para mi próximo pedido", "page.ui.saveMeHelp": "Tu nombre, número y dirección se guardan solo en este dispositivo, para que la próxima vez el formulario se rellene solo." },
  nl: { "page.ui.saveMe": "Mijn gegevens bewaren voor mijn volgende bestelling", "page.ui.saveMeHelp": "Je naam, nummer en adres worden alleen op dit apparaat bewaard, zodat het formulier de volgende keer al is ingevuld." },
  fa: { "page.ui.saveMe": "اطلاعات من را برای سفارش بعدی ذخیره کن", "page.ui.saveMeHelp": "نام، شماره و آدرس شما فقط روی همین دستگاه ذخیره می‌شود تا دفعه بعد فرم خودکار پر شود." },
};
export function upgradeSaveMe(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.saveme'").get()) return;
  const put = db.prepare("insert into texts(key,lang,value) values(?,?,?) on conflict(key,lang) do update set value=excluded.value where texts.value=''");
  for (const { code } of db.prepare("select code from languages").all() as { code: string }[]) for (const [k, v] of Object.entries(SAVEME_TEXTS[code] ?? {})) put.run(k, code, v);
  db.prepare("insert or replace into settings(key,value) values('seeded.saveme','1')").run();
}
