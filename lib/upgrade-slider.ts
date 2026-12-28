import type { Database } from "better-sqlite3";
// The free delivery slider's texts, in every language the site already has (English comes from lib/schema.ts).
// Runs once; texts are never replaced if they already have a value.
export const SLIDER_TEXTS: Record<string, Record<string, string>> = {
  ur: { "page.slider.amount": "{amount} یا زیادہ کے آرڈر پر ڈیلیوری مفت!", "page.slider.bottles": "{n} یا زیادہ بوتلوں پر ڈیلیوری مفت!", "page.slider.every": "ہر آرڈر پر ڈیلیوری مفت!" },
  ar: { "page.slider.amount": "توصيل مجاني للطلبات بقيمة {amount} أو أكثر!", "page.slider.bottles": "توصيل مجاني عند شراء {n} زجاجات أو أكثر!", "page.slider.every": "توصيل مجاني على كل طلب!" },
  es: { "page.slider.amount": "¡Envío GRATIS en pedidos desde {amount}!", "page.slider.bottles": "¡Envío GRATIS al comprar {n} o más botellas!", "page.slider.every": "¡Envío GRATIS en todos los pedidos!" },
  nl: { "page.slider.amount": "GRATIS bezorging bij bestellingen vanaf {amount}!", "page.slider.bottles": "GRATIS bezorging vanaf {n} flessen!", "page.slider.every": "GRATIS bezorging bij elke bestelling!" },
  fa: { "page.slider.amount": "ارسال رایگان برای سفارش‌های {amount} و بیشتر!", "page.slider.bottles": "ارسال رایگان با خرید {n} بطری یا بیشتر!", "page.slider.every": "ارسال رایگان برای همه سفارش‌ها!" },
};
export function upgradeSlider(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.slider'").get()) return;
  const put = db.prepare("insert into texts(key,lang,value) values(?,?,?) on conflict(key,lang) do update set value=excluded.value where texts.value=''");
  for (const { code } of db.prepare("select code from languages").all() as { code: string }[]) for (const [k, v] of Object.entries(SLIDER_TEXTS[code] ?? {})) put.run(k, code, v);
  db.prepare("insert or replace into settings(key,value) values('seeded.slider','1')").run();
}
