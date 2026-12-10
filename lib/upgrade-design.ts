import type { Database } from "better-sqlite3";
// The design refresh: a clearer home page title, the price line under the hero buttons, the star rating line,
// "Tell me on WhatsApp when it is back" and the empty bag suggestion, in every language the site already has
// (English comes from lib/schema.ts). New texts never replace a value that is already filled in. The home page
// title and text only change where they still have the old wording, so wording written in admin is kept.
const OLD: Record<string, Record<string, string>> = { "page.home.heroTitle": {
  en: "Nature's Heritage. Your Hair's Ritual.",
  ur: "قدرت کی وراثت، آپ کے بالوں کا معمول۔",
  ar: "إرث الطبيعة. طقس شعرك.",
  es: "La herencia de la naturaleza. El ritual de tu cabello.",
  nl: "Het erfgoed van de natuur. Het ritueel van je haar.",
  fa: "میراث طبیعت؛ آیین مراقبت از موی شما",
}, "page.home.heroText": {
  en: "Discover the power of 11 traditional herbs and 6 pure oils.",
  ur: "11 روایتی جڑی بوٹیوں اور 6 خالص تیلوں کی طاقت دریافت کریں۔",
  ar: "اكتشف قوة 11 عشبة تقليدية و6 زيوت نقية.",
  es: "Descubre el poder de 11 hierbas tradicionales y 6 aceites puros.",
  nl: "Ontdek de kracht van 11 traditionele kruiden en 6 pure oliën.",
  fa: "قدرت ۱۱ گیاه سنتی و ۶ روغن خالص را کشف کنید.",
} };
export const DESIGN_TEXTS: Record<string, Record<string, string>> = {
  en: { "page.home.heroTitle": "Stronger, shinier hair with 11 traditional herbs.", "page.home.heroText": "Amla, bhringraj, rosemary and 6 pure oils, slow-infused in small batches in Pakistan." },
  ur: {
    "page.home.heroTitle": "11 روایتی جڑی بوٹیوں سے مضبوط اور چمکدار بال۔", "page.home.heroText": "آملہ، بھرنگراج، روزمیری اور 6 خالص تیل، پاکستان میں چھوٹی کھیپ میں آہستہ آہستہ تیار کیے گئے۔",
    "page.home.heroNote": "صرف {from} سے · کیش آن ڈیلیوری · 3 سے 5 دن میں ڈیلیوری",
    "page.ui.ratingOne": "5 میں سے {avg} · 1 ریویو", "page.ui.ratingMany": "5 میں سے {avg} · {n} ریویوز",
    "page.ui.notifyMe": "واپس آنے پر مجھے واٹس ایپ پر بتائیں", "page.ui.notifyText": "السلام علیکم، {name} دوبارہ دستیاب ہو تو مجھے بتا دیں۔",
    "page.ui.emptyPick": "ہماری سب سے زیادہ بکنے والی پروڈکٹ", "page.ui.soldOut": "فی الحال ختم ہو گیا",
  },
  ar: {
    "page.home.heroTitle": "شعر أقوى وأكثر لمعانًا بـ11 عشبة تقليدية.", "page.home.heroText": "الأملا والبرينغراج وإكليل الجبل و6 زيوت نقية، منقوعة ببطء على دفعات صغيرة في باكستان.",
    "page.home.heroNote": "ابتداءً من {from} · الدفع عند الاستلام · التوصيل خلال 3 إلى 5 أيام",
    "page.ui.ratingOne": "{avg} من 5 · مراجعة واحدة", "page.ui.ratingMany": "{avg} من 5 · {n} مراجعات",
    "page.ui.notifyMe": "أخبرني عبر واتساب عند توفره", "page.ui.notifyText": "مرحبًا، أرجو إخباري عندما يتوفر {name} مجددًا.",
    "page.ui.emptyPick": "الأكثر مبيعًا لدينا", "page.ui.soldOut": "نفد مؤقتًا",
  },
  es: {
    "page.home.heroTitle": "Cabello más fuerte y brillante con 11 hierbas tradicionales.", "page.home.heroText": "Amla, bhringraj, romero y 6 aceites puros, infusionados lentamente en pequeños lotes en Pakistán.",
    "page.home.heroNote": "Desde {from} · Pago contra entrega · Entrega en 3 a 5 días",
    "page.ui.ratingOne": "{avg} de 5 · 1 reseña", "page.ui.ratingMany": "{avg} de 5 · {n} reseñas",
    "page.ui.notifyMe": "Avísame por WhatsApp cuando vuelva", "page.ui.notifyText": "Hola, avísenme cuando {name} vuelva a estar disponible.",
    "page.ui.emptyPick": "Nuestro más vendido", "page.ui.soldOut": "Agotado por ahora",
  },
  nl: {
    "page.home.heroTitle": "Sterker, glanzender haar met 11 traditionele kruiden.", "page.home.heroText": "Amla, bhringraj, rozemarijn en 6 pure oliën, langzaam getrokken in kleine batches in Pakistan.",
    "page.home.heroNote": "Vanaf {from} · Betalen bij levering · Bezorgd in 3 tot 5 dagen",
    "page.ui.ratingOne": "{avg} van 5 · 1 review", "page.ui.ratingMany": "{avg} van 5 · {n} reviews",
    "page.ui.notifyMe": "Laat het me via WhatsApp weten als het terug is", "page.ui.notifyText": "Hoi, laat me alsjeblieft weten wanneer {name} weer op voorraad is.",
    "page.ui.emptyPick": "Onze bestseller", "page.ui.soldOut": "Tijdelijk uitverkocht",
  },
  fa: {
    "page.home.heroTitle": "موهایی قوی‌تر و درخشان‌تر با ۱۱ گیاه سنتی.", "page.home.heroText": "آملا، برینگراج، رزماری و ۶ روغن خالص، با دم‌کردن آرام در دسته‌های کوچک در پاکستان.",
    "page.home.heroNote": "از {from} · پرداخت در محل · تحویل در ۳ تا ۵ روز",
    "page.ui.ratingOne": "{avg} از ۵ · ۱ نظر", "page.ui.ratingMany": "{avg} از ۵ · {n} نظر",
    "page.ui.notifyMe": "وقتی موجود شد در واتس‌اپ خبرم کنید", "page.ui.notifyText": "سلام، لطفاً وقتی {name} دوباره موجود شد به من خبر دهید.",
    "page.ui.emptyPick": "پرفروش‌ترین محصول ما", "page.ui.soldOut": "فعلاً تمام شده",
  },
};
export function upgradeDesign(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.design2'").get()) return;
  const put = db.prepare("insert into texts(key,lang,value) values(?,?,?) on conflict(key,lang) do update set value=excluded.value where texts.value=''");
  const swap = db.prepare("update texts set value=? where key=? and lang=? and value=?");
  for (const { code } of db.prepare("select code from languages").all() as { code: string }[]) {
    const all = DESIGN_TEXTS[code] ?? {};
    for (const [k, v] of Object.entries(all)) if (OLD[k]) { if (OLD[k][code]) swap.run(v, k, code, OLD[k][code]); } else put.run(k, code, v);
  }
  db.prepare("insert or replace into settings(key,value) values('seeded.design2','1')").run();
}
