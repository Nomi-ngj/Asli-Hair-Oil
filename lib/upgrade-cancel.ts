import type { Database } from "better-sqlite3";
// The line a customer sees, on the tracking page and in the WhatsApp status update, when an order paid by transfer is
// cancelled after its payment was rejected (screenshot fake or unclear, or payment not received), in every language the
// site already has (English comes from lib/schema.ts). Runs once; texts are never replaced if they already exist.
export const CANCEL_TEXTS: Record<string, Record<string, string>> = {
  ur: { "page.track.dCancelledPay": "یہ آرڈر منسوخ کر دیا گیا کیونکہ ہم آپ کی ادائیگی کی تصدیق نہیں کر سکے۔ اگر آپ ادائیگی کر چکے ہیں تو ادائیگی کے اسکرین شاٹ اور ٹرانزیکشن آئی ڈی کے ساتھ ہم سے رابطہ کریں۔" },
  ar: { "page.track.dCancelledPay": "تم إلغاء هذا الطلب لأننا لم نتمكن من تأكيد دفعتك. إذا كنت قد دفعت بالفعل، تواصل معنا مع لقطة شاشة الدفع ورقم العملية." },
  es: { "page.track.dCancelledPay": "Este pedido se ha cancelado porque no pudimos confirmar tu pago. Si ya pagaste, escríbenos con la captura del pago y el número de transacción." },
};
export function upgradeCancel(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.cancelpay'").get()) return;
  const put = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)");
  for (const { code } of db.prepare("select code from languages").all() as { code: string }[]) for (const [k, v] of Object.entries(CANCEL_TEXTS[code] ?? {})) put.run(k, code, v);
  db.prepare("insert or replace into settings(key,value) values('seeded.cancelpay','1')").run();
}
