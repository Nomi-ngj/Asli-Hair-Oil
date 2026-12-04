import type { Database } from "better-sqlite3";
// Starting texts for search engines. They are written once into the database; after that the admin owns them.
type L = [en: string, ur: string];
type Guide = { slug: string; image: string; t: Record<string, L> };
const PRODUCT: Record<string, L> = {
  seo: ["Herbal Hair Oil {size}: Price in Pakistan | ASLI Naturals", "ہربل ہیئر آئل {size} کی قیمت پاکستان میں | اصلی نیچرلز"],
  seoDesc: ["ASLI Naturals herbal hair oil ({size}) for {price}. 11 herbs and 6 pure oils, with amla, bhringraj, rosemary and Vitamin E. Order online in Pakistan.", "اصلی نیچرلز ہربل ہیئر آئل ({size})، قیمت {price}۔ آملہ، بھرنگراج، روزمیری اور وٹامن ای کے ساتھ 11 جڑی بوٹیاں اور 6 خالص تیل۔ آن لائن آرڈر کریں۔"],
  seoKeys: ["herbal hair oil price in pakistan, herbal hair oil, hair oil for growth, hair oil for hair fall, asli hair oil, original hair oil, balon ka tel", "ہربل ہیئر آئل کی قیمت، ہربل ہیئر آئل، بالوں کا تیل، بالوں کے لیے بہترین تیل، بال گرنے کا تیل، اصلی ہیئر آئل"],
};
const FAQS: Record<"question" | "answer", L>[] = [
  { question: ["What is the price of ASLI Naturals herbal hair oil in Pakistan?", "پاکستان میں اصلی نیچرلز ہربل ہیئر آئل کی قیمت کیا ہے؟"], answer: ["The {size} bottle is {price}. The delivery fee depends on your city, and you see it at checkout before you place the order.", "{size} کی بوتل کی قیمت {price} ہے۔ ترسیل کی فیس آپ کے شہر کے مطابق ہے اور آرڈر دینے سے پہلے چیک آؤٹ پر نظر آتی ہے۔"] },
  { question: ["Which cities in Pakistan do you deliver to?", "آپ پاکستان کے کن شہروں میں ترسیل کرتے ہیں؟"], answer: ["You can order from any city in Pakistan. Choose your city and area at checkout. If your city is not in the list, choose \"Another city\" and type its name.", "آپ پاکستان کے کسی بھی شہر سے آرڈر کر سکتے ہیں۔ چیک آؤٹ پر اپنا شہر اور علاقہ منتخب کریں۔ اگر آپ کا شہر فہرست میں نہ ہو تو دوسرا شہر منتخب کر کے نام لکھیں۔"] },
];
const GUIDES: Guide[] = [
  { slug: "best-herbal-hair-oil-in-pakistan", image: "oil-texture", t: {
    title: ["How to choose the best herbal hair oil in Pakistan", "پاکستان میں بہترین ہربل ہیئر آئل کیسے چنیں"],
    excerpt: ["Six simple checks before you buy a hair oil: ingredients, base oils, size, price, smell and promises.", "ہیئر آئل خریدنے سے پہلے چھ آسان باتیں: اجزاء، بنیادی تیل، سائز، قیمت، خوشبو اور دعوے۔"],
    body: [`There are many hair oils in Pakistan, and the bottles often say the same things. These checks help you choose one that suits you.

## Read the full ingredient list
A good herbal hair oil tells you every herb and oil inside it. Look for names you know, such as amla, bhringraj, methi and rosemary. Be careful with a bottle that only says "herbal blend".

## Look at the base oils
Most of the bottle is the base oil. Coconut and sesame are the classic choices. Castor oil is thick, and almond oil feels lighter.

## Compare the price with the size
A cheap small bottle can cost more per ml than a big one. Divide the price by the ml to compare fairly. ASLI Naturals herbal hair oil is {price} for {size}.

## Check the smell and the feel
You will use the oil often, so you should enjoy it. Rosemary, peppermint, rose and sandalwood give a natural herbal smell.

## Be careful with big promises
Hair oil helps soften and condition hair and makes it look healthier. No oil can promise new hair in a few days. If you lose a lot of hair, speak to a doctor.

## Try a little first
Put a drop on your inner arm and wait a day. If your skin gets red or itchy, do not use the oil.`, `پاکستان میں بہت سے ہیئر آئل ملتے ہیں اور اکثر بوتلوں پر ایک جیسی باتیں لکھی ہوتی ہیں۔ یہ باتیں آپ کو اپنے لیے مناسب تیل چننے میں مدد دیں گی۔

## اجزاء کی پوری فہرست پڑھیں
اچھا ہربل ہیئر آئل اپنی ہر جڑی بوٹی اور ہر تیل کا نام بتاتا ہے۔ آملہ، بھرنگراج، میتھی اور روزمیری جیسے جانے پہچانے نام دیکھیں۔ جس بوتل پر صرف ہربل لکھا ہو اس میں احتیاط کریں۔

## بنیادی تیل دیکھیں
بوتل کا بڑا حصہ بنیادی تیل ہوتا ہے۔ ناریل اور تل کا تیل روایتی انتخاب ہیں۔ ارنڈی کا تیل گاڑھا ہوتا ہے اور بادام کا تیل ہلکا محسوس ہوتا ہے۔

## قیمت اور سائز کا موازنہ کریں
چھوٹی سستی بوتل کبھی کبھی بڑی بوتل سے مہنگی پڑتی ہے۔ قیمت کو ملی لیٹر پر تقسیم کر کے موازنہ کریں۔ اصلی نیچرلز ہربل ہیئر آئل {size} کی قیمت {price} ہے۔

## خوشبو اور احساس دیکھیں
یہ تیل آپ بار بار لگائیں گے، اس لیے پسند آنا چاہیے۔ روزمیری، پیپرمنٹ، گلاب اور صندل قدرتی خوشبو دیتے ہیں۔

## بڑے دعووں سے محتاط رہیں
تیل بالوں کو نرم کرتا ہے اور انہیں صحت مند دکھاتا ہے۔ کوئی تیل چند دنوں میں نئے بالوں کا وعدہ نہیں کر سکتا۔ اگر بال بہت زیادہ گر رہے ہوں تو ڈاکٹر سے بات کریں۔

## پہلے تھوڑا سا آزمائیں
بازو کے اندرونی حصے پر ایک قطرہ لگا کر ایک دن انتظار کریں۔ اگر جلد سرخ ہو یا خارش ہو تو تیل استعمال نہ کریں۔`],
    seo: ["Best Herbal Hair Oil in Pakistan: How to Choose", "پاکستان میں بہترین ہربل ہیئر آئل کیسے چنیں"],
    seoDesc: ["Six simple checks to choose the best herbal hair oil in Pakistan: ingredients, base oils, price per ml, smell, promises and a skin test.", "پاکستان میں بالوں کے لیے بہترین تیل چننے کی چھ آسان باتیں: اجزاء، بنیادی تیل، قیمت، خوشبو، دعوے اور جلد کا ٹیسٹ۔"],
    seoKeys: ["best herbal hair oil in pakistan, best hair oil in pakistan, hair oil brands in pakistan, hair oil price in pakistan", "بالوں کے لیے بہترین تیل، بہترین ہیئر آئل، ہیئر آئل کی قیمت"] } },
  { slug: "amla-oil-for-hair", image: "amla", t: {
    title: ["Amla oil for hair: how it is used", "بالوں کے لیے آملہ کا تیل: استعمال کا طریقہ"],
    excerpt: ["Why amla has been part of hair oiling in Pakistan for so long, and how to use it at home.", "آملہ کیوں برسوں سے بالوں کے تیل کا حصہ ہے اور اسے گھر پر کیسے استعمال کریں۔"],
    body: [`Amla is a small green fruit, also called Indian gooseberry. Families in Pakistan have put it in hair oil for generations.

## What amla does for hair
Amla is rich in Vitamin C and other plant compounds. In oil, it is used to condition the hair, so it feels softer and looks shinier. It is a care ingredient, not a medicine.

## Amla with other herbs
Amla is often mixed with bhringraj, methi and rosemary. Coconut or sesame oil carries the herbs. ASLI Naturals herbal hair oil uses amla with ten more herbs and six pure oils.

## A simple way to use it
Warm a little oil between your hands. Part your hair and massage the scalp gently with your fingertips. Then pull the rest of the oil through the lengths. Wash it out with a mild shampoo.

## Who should be careful
If you have a skin problem on your scalp, ask a doctor first. Always test a drop on your arm before the first use.`, `آملہ ایک چھوٹا سبز پھل ہے۔ پاکستان میں گھرانے نسلوں سے اسے بالوں کے تیل میں شامل کرتے آئے ہیں۔

## آملہ بالوں کے لیے کیا کرتا ہے
آملہ میں وٹامن سی اور دوسرے نباتاتی اجزاء ہوتے ہیں۔ تیل میں اسے بالوں کو نرم رکھنے اور چمک کے لیے استعمال کیا جاتا ہے۔ یہ دیکھ بھال کا جزو ہے، دوا نہیں۔

## آملہ اور دوسری جڑی بوٹیاں
آملہ کو اکثر بھرنگراج، میتھی اور روزمیری کے ساتھ ملایا جاتا ہے۔ ناریل یا تل کا تیل ان جڑی بوٹیوں کی بنیاد بنتا ہے۔ اصلی نیچرلز ہربل ہیئر آئل میں آملہ کے ساتھ مزید دس جڑی بوٹیاں اور چھ خالص تیل شامل ہیں۔

## استعمال کا آسان طریقہ
تھوڑا سا تیل ہتھیلیوں میں گرم کریں۔ بالوں میں مانگ نکال کر انگلیوں سے سر کی ہلکی مالش کریں۔ باقی تیل بالوں کی لمبائی پر لگائیں۔ پھر ہلکے شیمپو سے دھو لیں۔

## کون احتیاط کرے
اگر سر کی جلد پر کوئی مسئلہ ہو تو پہلے ڈاکٹر سے پوچھیں۔ پہلی بار استعمال سے پہلے بازو پر ایک قطرہ لگا کر دیکھیں۔`],
    seo: ["Amla Oil for Hair: Benefits and How to Use It", "بالوں کے لیے آملہ کا تیل: فائدے اور استعمال"],
    seoDesc: ["What amla oil is used for in hair care, which herbs go well with it, and a simple way to oil your hair at home in Pakistan.", "بالوں کی دیکھ بھال میں آملہ کا تیل کیوں استعمال ہوتا ہے، کن جڑی بوٹیوں کے ساتھ ملتا ہے اور گھر پر لگانے کا آسان طریقہ۔"],
    seoKeys: ["amla oil for hair, amla oil benefits for hair, amla oil price in pakistan, amla hair oil", "آملہ کا تیل، بالوں کے لیے آملہ کا تیل، آملہ کے فائدے"] } },
  { slug: "rosemary-oil-for-hair", image: "rosemary", t: {
    title: ["Rosemary oil for hair: what to know", "بالوں کے لیے روزمیری آئل: جاننے کی باتیں"],
    excerpt: ["What rosemary oil is, how people use it, and why it should always be mixed with another oil.", "روزمیری آئل کیا ہے، لوگ اسے کیسے استعمال کرتے ہیں اور اسے ہمیشہ دوسرے تیل میں کیوں ملانا چاہیے۔"],
    body: [`Rosemary oil is one of the most searched hair oils in Pakistan today. Here is what it is and how to use it with care.

## Two kinds of rosemary oil
Rosemary essential oil is strong and comes from steam. Rosemary-infused oil is a base oil in which the leaves have rested. ASLI Naturals herbal hair oil contains the herb and the essential oil.

## Never use the essential oil alone
Pure essential oil can burn or irritate the skin. It should always be mixed into a base oil such as coconut or sesame. A ready herbal hair oil is already mixed.

## What people like about it
Rosemary has a fresh, clean smell and makes a scalp massage feel good. Research on rosemary and hair growth is still small, so treat it as care and not as a cure.

## How to use it
Massage a small amount into the scalp for a few minutes. Leave it on for a while, then wash your hair with a mild shampoo.

## Who should be careful
Ask a doctor first if you are pregnant, have epilepsy, or have sensitive skin.`, `روزمیری آئل آج پاکستان میں سب سے زیادہ تلاش کیے جانے والے ہیئر آئلز میں سے ایک ہے۔ جانیے یہ کیا ہے اور اسے احتیاط سے کیسے استعمال کریں۔

## روزمیری آئل کی دو قسمیں
روزمیری ایسنشل آئل تیز ہوتا ہے اور بھاپ سے نکالا جاتا ہے۔ دوسری قسم میں روزمیری کے پتے بنیادی تیل میں رکھے جاتے ہیں۔ اصلی نیچرلز ہربل ہیئر آئل میں روزمیری کی بوٹی اور ایسنشل آئل دونوں شامل ہیں۔

## ایسنشل آئل اکیلا نہ لگائیں
خالص ایسنشل آئل جلد کو جلا سکتا ہے۔ اسے ہمیشہ ناریل یا تل جیسے بنیادی تیل میں ملائیں۔ تیار ہربل ہیئر آئل پہلے سے ملا ہوا ہوتا ہے۔

## لوگ اسے کیوں پسند کرتے ہیں
روزمیری کی خوشبو تازہ ہوتی ہے اور سر کی مالش اچھی لگتی ہے۔ بالوں کی نشوونما پر تحقیق ابھی کم ہے، اس لیے اسے دیکھ بھال سمجھیں، علاج نہیں۔

## استعمال کا طریقہ
تھوڑا سا تیل لے کر چند منٹ سر کی مالش کریں۔ کچھ دیر لگا رہنے دیں، پھر ہلکے شیمپو سے دھو لیں۔

## کون احتیاط کرے
حمل، مرگی یا حساس جلد کی صورت میں پہلے ڈاکٹر سے پوچھیں۔`],
    seo: ["Rosemary Oil for Hair: How to Use It Safely", "بالوں کے لیے روزمیری آئل: استعمال اور احتیاط"],
    seoDesc: ["What rosemary oil is, why it must be mixed with a base oil, and how to use it in your hair care routine in Pakistan.", "روزمیری آئل کیا ہے، اسے بنیادی تیل میں ملانا کیوں ضروری ہے اور بالوں میں کیسے لگائیں۔"],
    seoKeys: ["rosemary oil for hair, rosemary oil for hair growth, rosemary oil price in pakistan", "روزمیری آئل، بالوں کے لیے روزمیری آئل، روزمیری کا تیل"] } },
  { slug: "hair-oil-for-hair-fall", image: "ritual", t: {
    title: ["Hair oil and hair fall: good habits that help", "بال گرنا اور تیل: چند اچھی عادتیں"],
    excerpt: ["Why hair breaks, how oiling can help against breakage, and when to see a doctor.", "بال کیوں ٹوٹتے ہیں، تیل ٹوٹنے سے کیسے بچاتا ہے اور ڈاکٹر سے کب ملیں۔"],
    body: [`It is normal to lose some hair every day. Doctors often say 50 to 100 hairs a day is usual. Much of what people call hair fall is hair that breaks.

## How oil can help
Oil coats the hair and makes it slide more easily. That means less pulling when you comb, so fewer hairs break. Oil cannot treat the medical causes of hair loss.

## How to oil your hair
Use a small amount. Massage the scalp gently and do not rub hard. Comb with a wide-tooth comb and start at the ends.

## How often
Once or twice a week is enough for most people. If your scalp is oily or you have dandruff, use less and wash it out sooner.

## Habits that protect hair
Avoid tight hairstyles and very hot tools. Do not comb hair roughly when it is wet. Eat enough protein and iron.

## When to see a doctor
See a doctor if hair falls suddenly, comes out in patches, or if your scalp hurts. Illness, stress, low iron and thyroid problems can all be the cause.`, `روزانہ کچھ بال گرنا معمول کی بات ہے۔ ڈاکٹر عام طور پر 50 سے 100 بال روزانہ کو معمول کہتے ہیں۔ جسے لوگ بال گرنا کہتے ہیں وہ اکثر بالوں کا ٹوٹنا ہوتا ہے۔

## تیل کیسے مدد کرتا ہے
تیل بالوں پر تہہ بناتا ہے، اس لیے کنگھی کرتے وقت کم کھنچاؤ ہوتا ہے اور بال کم ٹوٹتے ہیں۔ تیل بال گرنے کی طبی وجوہات کا علاج نہیں ہے۔

## تیل کیسے لگائیں
تھوڑی مقدار لیں۔ سر کی ہلکی مالش کریں اور زور سے نہ رگڑیں۔ چوڑے دانتوں والی کنگھی سے سروں کی طرف سے شروع کریں۔

## کتنی بار
زیادہ تر لوگوں کے لیے ہفتے میں ایک یا دو بار کافی ہے۔ اگر سر چکنا ہو یا خشکی ہو تو کم تیل لگائیں اور جلدی دھو لیں۔

## بالوں کی حفاظت کی عادتیں
بہت کسے ہوئے بال اور بہت گرم آلات سے بچیں۔ گیلے بالوں میں زور سے کنگھی نہ کریں۔ خوراک میں پروٹین اور آئرن شامل رکھیں۔

## ڈاکٹر سے کب ملیں
اگر بال اچانک گرنے لگیں، جگہ جگہ سے خالی ہوں یا سر میں درد ہو تو ڈاکٹر سے ملیں۔ بیماری، ذہنی دباؤ، آئرن کی کمی اور تھائرائڈ بھی وجہ ہو سکتے ہیں۔`],
    seo: ["Hair Oil for Hair Fall: Habits That Help | ASLI Naturals", "بال گرنے کا تیل اور اچھی عادتیں | اصلی نیچرلز"],
    seoDesc: ["How hair oil helps against breakage, how often to oil your hair, and when hair fall needs a doctor. A simple guide from Pakistan.", "تیل بالوں کو ٹوٹنے سے کیسے بچاتا ہے، ہفتے میں کتنی بار لگائیں اور بال گرنے پر ڈاکٹر سے کب ملیں۔"],
    seoKeys: ["hair oil for hair fall, hair fall oil, best hair oil for hair fall in pakistan, baal girne ka ilaj", "بال گرنے کا تیل، بال گرنے کا علاج، بالوں کا تیل"] } },
];
export function seedSeo(db: Database, urdu: Record<string, string>) {
  if (db.prepare("select 1 from settings where key='seeded.seo'").get()) return;
  const put = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)"); const hasUr = !!db.prepare("select 1 from languages where code='ur'").get();
  const both = (id: number | bigint, t: Record<string, L>) => { for (const [k, [en, ur]] of Object.entries(t)) { put.run(`item.${id}.${k}`, "en", en); if (hasUr) put.run(`item.${id}.${k}`, "ur", ur); } };
  const sort = (type: string) => (db.prepare("select coalesce(max(sort),-1)+1 n from items where type=?").get(type) as { n: number }).n;
  const add = (type: string, data: object, t: Record<string, L>) => both(db.prepare("insert into items(type,sort,published,data) values(?,?,1,?)").run(type, sort(type), JSON.stringify(data)).lastInsertRowid, t);
  const product = db.prepare("select id from items where type='product' and data like '%\"herbal-hair-oil\"%'").get() as { id: number } | undefined; if (product) both(product.id, PRODUCT);
  for (const f of FAQS) add("faq", { contact: true, product: true }, f);
  for (const g of GUIDES) add("guide", { slug: g.slug, image: (db.prepare("select id from media where key=?").get(g.image) as { id: number } | undefined)?.id ?? null, date: "2026-12-04" }, g.t);
  if (hasUr) for (const [k, v] of Object.entries(urdu)) if (/^page\.guides\.|\.seo(Desc|Keys)?$|^page\.(home\.guide|ui\.(guides|readGuide))/.test(k)) put.run(k, "ur", v);
  db.prepare("insert into settings values('seeded.seo','1')").run();
}
