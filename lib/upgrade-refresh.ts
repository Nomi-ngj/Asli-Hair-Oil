import type { Database } from "better-sqlite3";
// The Refresh button, the payment notice title and the Payment confirmed step on the order tracking page, in every language the site already has
// (English comes from lib/schema.ts). Runs once; texts are never replaced if they already have a value.
export const REFRESH_TEXTS: Record<string, Record<string, string>> = {
  ur: { "page.track.tooManyWait": "غلط آرڈر نمبر یا فون کے ساتھ بہت زیادہ کوششیں۔ براہ کرم {n} منٹ انتظار کریں اور دوبارہ کوشش کریں۔", "page.track.sPaid": "ادائیگی کی تصدیق ہو گئی", "page.track.dPaid": "ہمیں آپ کی ادائیگی مل گئی ہے۔ شکریہ!", "page.track.dPaidWait": "ہم آپ کی ادائیگی کی تصدیق کر رہے ہیں۔", "page.track.payAttention": "توجہ درکار: آپ کی ادائیگی", "page.track.refresh": "تازہ کریں", "page.track.refreshing": "تازہ ہو رہا ہے..." },
  ar: { "page.track.tooManyWait": "محاولات كثيرة برقم طلب أو هاتف غير صحيح. يرجى الانتظار {n} دقيقة ثم المحاولة مرة أخرى.", "page.track.sPaid": "تم تأكيد الدفع", "page.track.dPaid": "استلمنا دفعتك. شكرًا لك!", "page.track.dPaidWait": "بانتظار تأكيد دفعتك.", "page.track.payAttention": "إجراء مطلوب: الدفع", "page.track.refresh": "تحديث", "page.track.refreshing": "جارٍ التحديث..." },
  es: { "page.track.tooManyWait": "Demasiados intentos con un número de pedido o teléfono incorrecto. Espera {n} minutos e inténtalo de nuevo.", "page.track.sPaid": "Pago confirmado", "page.track.dPaid": "Hemos recibido tu pago. ¡Gracias!", "page.track.dPaidWait": "Esperando a que confirmemos tu pago.", "page.track.payAttention": "Acción necesaria: tu pago", "page.track.refresh": "Actualizar", "page.track.refreshing": "Actualizando..." },
  nl: { "page.track.tooManyWait": "Te veel pogingen met een verkeerd ordernummer of telefoonnummer. Wacht {n} minuten en probeer het opnieuw.", "page.track.sPaid": "Betaling bevestigd", "page.track.dPaid": "We hebben je betaling ontvangen. Bedankt!", "page.track.dPaidWait": "We moeten je betaling nog bevestigen.", "page.track.payAttention": "Actie nodig: je betaling", "page.track.refresh": "Vernieuwen", "page.track.refreshing": "Bezig met vernieuwen..." },
  fa: { "page.track.tooManyWait": "تلاش‌های زیادی با شماره سفارش یا تلفن اشتباه. لطفاً {n} دقیقه صبر کنید و دوباره امتحان کنید.", "page.track.sPaid": "پرداخت تأیید شد", "page.track.dPaid": "پرداخت شما را دریافت کردیم. سپاسگزاریم!", "page.track.dPaidWait": "در انتظار تأیید پرداخت شما.", "page.track.payAttention": "اقدام لازم: پرداخت شما", "page.track.refresh": "به‌روزرسانی", "page.track.refreshing": "در حال به‌روزرسانی..." },
};
export function upgradeRefresh(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.refresh4'").get()) return;
  const put = db.prepare("insert into texts(key,lang,value) values(?,?,?) on conflict(key,lang) do update set value=excluded.value where texts.value=''");
  for (const { code } of db.prepare("select code from languages").all() as { code: string }[]) for (const [k, v] of Object.entries(REFRESH_TEXTS[code] ?? {})) put.run(k, code, v);
  db.prepare("insert or replace into settings(key,value) values('seeded.refresh4','1')").run();
}
