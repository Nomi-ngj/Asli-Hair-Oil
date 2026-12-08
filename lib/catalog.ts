import type { Database } from "better-sqlite3";
// 30 more products, a product type for every product, and the shop's sort and filter words, in every language. Runs once.
// Prices and texts are starting points: change them in admin (Products).
export const GROUPS = ["oil", "shampoo", "conditioner", "serum", "mask", "scalp", "care"] as const;
export type Group = (typeof GROUPS)[number];
type Lang = "en" | "ur" | "ar" | "es";
type L = Record<Lang, string>;
const SIZE: Record<Lang, (n: number) => string> = { en: (n) => `${n}ml`, ur: (n) => `${n} ملی لیٹر`, ar: (n) => `${n} مل`, es: (n) => `${n} ml` };
const BADGE: Record<Group, L> = {
  oil: { en: "Natural Hair Oil", ur: "قدرتی ہیئر آئل", ar: "زيت شعر طبيعي", es: "Aceite capilar natural" },
  shampoo: { en: "Gentle Herbal Shampoo", ur: "نرم ہربل شیمپو", ar: "شامبو عشبي لطيف", es: "Champú herbal suave" },
  conditioner: { en: "Botanical Conditioner", ur: "نباتاتی کنڈیشنر", ar: "بلسم نباتي", es: "Acondicionador botánico" },
  serum: { en: "Lightweight Hair Serum", ur: "ہلکا ہیئر سیرم", ar: "سيروم شعر خفيف", es: "Sérum capilar ligero" },
  mask: { en: "Weekly Hair Mask", ur: "ہفتہ وار ہیئر ماسک", ar: "قناع شعر أسبوعي", es: "Mascarilla capilar semanal" },
  scalp: { en: "Scalp Care", ur: "سر کی جلد کی دیکھ بھال", ar: "عناية بفروة الرأس", es: "Cuidado del cuero cabelludo" },
  care: { en: "Leave-in Care", ur: "لیو اِن کیئر", ar: "عناية بدون شطف", es: "Cuidado sin aclarado" },
};
// The words on the shop page. English is the default in lib/schema.ts.
export const SHOP_TEXTS: Record<Exclude<Lang, "en">, Record<string, string>> = {
  ur: { filters: "فلٹرز", sortBy: "ترتیب", sortFeatured: "نمایاں", sortPopular: "سب سے زیادہ مقبول", sortNew: "سب سے نئے", sortPriceUp: "قیمت: کم سے زیادہ", sortPriceDown: "قیمت: زیادہ سے کم", sortName: "نام: حروفِ تہجی کے لحاظ سے", productType: "پروڈکٹ کی قسم", allTypes: "تمام پروڈکٹس", sizeLabel: "سائز", sizeAll: "کوئی بھی سائز", sizeS: "100 ملی لیٹر تک", sizeM: "101 سے 250 ملی لیٹر", sizeL: "250 ملی لیٹر سے زیادہ", priceLabel: "قیمت", priceMin: "کم از کم", priceMax: "زیادہ سے زیادہ", inStockOnly: "صرف دستیاب", applyFilters: "لاگو کریں", clearFilters: "سب صاف کریں", showingN: "{n} پروڈکٹس", showing1: "1 پروڈکٹ", noProducts: "ان فلٹرز سے کوئی پروڈکٹ نہیں ملی۔", grpOil: "ہیئر آئل", grpShampoo: "شیمپو", grpConditioner: "کنڈیشنر", grpSerum: "سیرم", grpMask: "ہیئر ماسک", grpScalp: "سر کی جلد کی دیکھ بھال", grpCare: "لیو اِن اور اسٹائلنگ", unitMl: "{n} ملی لیٹر", unitL: "{n} لیٹر", unitG: "{n} گرام", unitKg: "{n} کلو", unitOz: "{n} فلوئڈ اونس", unitPcs: "{n} عدد", buyAs: "خریدنے کا طریقہ", buyAll: "بنڈل اور سنگل", buyBundle: "بنڈل ڈیلز", buySingle: "سنگل پروڈکٹس" },
  ar: { filters: "الفلاتر", sortBy: "ترتيب حسب", sortFeatured: "المميزة", sortPopular: "الأكثر رواجًا", sortNew: "الأحدث", sortPriceUp: "السعر: من الأقل إلى الأعلى", sortPriceDown: "السعر: من الأعلى إلى الأقل", sortName: "الاسم: أبجديًا", productType: "نوع المنتج", allTypes: "جميع المنتجات", sizeLabel: "الحجم", sizeAll: "أي حجم", sizeS: "حتى 100 مل", sizeM: "من 101 إلى 250 مل", sizeL: "أكثر من 250 مل", priceLabel: "السعر", priceMin: "الحد الأدنى", priceMax: "الحد الأقصى", inStockOnly: "المتوفر فقط", applyFilters: "تطبيق", clearFilters: "مسح الكل", showingN: "{n} منتجات", showing1: "منتج واحد", noProducts: "لا توجد منتجات تطابق هذه الفلاتر.", grpOil: "زيوت الشعر", grpShampoo: "الشامبو", grpConditioner: "البلسم", grpSerum: "السيروم", grpMask: "أقنعة الشعر", grpScalp: "العناية بفروة الرأس", grpCare: "منتجات بدون شطف وتصفيف", unitMl: "{n} مل", unitL: "{n} لتر", unitG: "{n} غ", unitKg: "{n} كغ", unitOz: "{n} أونصة سائلة", unitPcs: "{n} قطع", buyAs: "طريقة الشراء", buyAll: "العروض المجمعة والمنتجات الفردية", buyBundle: "عروض الباقات", buySingle: "منتجات فردية" },
  es: { filters: "Filtros", sortBy: "Ordenar por", sortFeatured: "Destacados", sortPopular: "Más populares", sortNew: "Más nuevos", sortPriceUp: "Precio: de menor a mayor", sortPriceDown: "Precio: de mayor a menor", sortName: "Nombre: de la A a la Z", productType: "Tipo de producto", allTypes: "Todos los productos", sizeLabel: "Tamaño", sizeAll: "Cualquier tamaño", sizeS: "Hasta 100 ml", sizeM: "De 101 a 250 ml", sizeL: "Más de 250 ml", priceLabel: "Precio", priceMin: "Mín.", priceMax: "Máx.", inStockOnly: "Solo disponibles", applyFilters: "Aplicar", clearFilters: "Borrar todo", showingN: "{n} productos", showing1: "1 producto", noProducts: "Ningún producto coincide con estos filtros.", grpOil: "Aceites capilares", grpShampoo: "Champús", grpConditioner: "Acondicionadores", grpSerum: "Sérums", grpMask: "Mascarillas", grpScalp: "Cuidado del cuero cabelludo", grpCare: "Sin aclarado y peinado", unitMl: "{n} ml", unitL: "{n} l", unitG: "{n} g", unitKg: "{n} kg", unitOz: "{n} fl oz", unitPcs: "{n} uds.", buyAs: "Comprar como", buyAll: "Packs e individuales", buyBundle: "Packs de ahorro", buySingle: "Productos individuales" },
};
// [name, tagline, description, highlights separated by |]
type T = [string, string, string, string];
type P = { slug: string; group: Group; ml: number; price: number; img: string[] } & Record<Lang, T>;
const PRODUCTS: P[] = [
  // Hair oils
  { slug: "rosemary-hair-oil", group: "oil", ml: 100, price: 650, img: ["rosemary", "oil-texture"],
    en: ["Rosemary Hair Oil", "Fresh rosemary for a stronger-looking scalp routine.", "Rosemary leaves steeped in cold-pressed sesame and almond oil. Massage into the scalp two to three times a week for hair that looks thicker and healthier.", "Rosemary leaf infusion|Cold-pressed sesame and almond oil|Light, non-sticky finish"],
    ur: ["روزمیری ہیئر آئل", "مضبوط نظر آنے والی جڑوں کے لیے تازہ روزمیری۔", "روزمیری کے پتے کولڈ پریسڈ تل اور بادام کے تیل میں بھگو کر تیار کیا گیا۔ ہفتے میں دو سے تین بار سر کی جلد پر مالش کریں تاکہ بال گھنے اور صحت مند نظر آئیں۔", "روزمیری کے پتوں کا عرق|کولڈ پریسڈ تل اور بادام کا تیل|ہلکا، چپچپاہٹ سے پاک"],
    ar: ["زيت إكليل الجبل للشعر", "إكليل جبل طازج لروتين فروة رأس أقوى مظهرًا.", "أوراق إكليل الجبل منقوعة في زيتَي السمسم واللوز المعصورين على البارد. للتدليك على فروة الرأس مرتين إلى ثلاث مرات أسبوعيًا لشعر يبدو أكثف وأكثر صحة.", "منقوع أوراق إكليل الجبل|زيتا السمسم واللوز المعصوران على البارد|ملمس خفيف غير لزج"],
    es: ["Aceite Capilar de Romero", "Romero fresco para un cuero cabelludo de aspecto más fuerte.", "Hojas de romero maceradas en aceites de sésamo y almendra prensados en frío. Masajea el cuero cabelludo dos o tres veces por semana para un cabello de aspecto más denso y sano.", "Infusión de hojas de romero|Aceites de sésamo y almendra prensados en frío|Acabado ligero, no graso"] },
  { slug: "onion-black-seed-hair-oil", group: "oil", ml: 200, price: 690, img: ["kalonji-oil", "oil-texture"],
    en: ["Onion & Black Seed Hair Oil", "A classic blend for hair that sheds less in the comb.", "Red onion extract with kalonji and coconut oil, a favourite home remedy made easy. Use before washing to help reduce breakage from combing.", "Red onion extract|Kalonji (black seed) oil|Mild, fresh scent"],
    ur: ["پیاز اور کلونجی ہیئر آئل", "کنگھی میں کم ٹوٹتے بالوں کے لیے روایتی مرکب۔", "سرخ پیاز کا عرق، کلونجی اور ناریل کا تیل، گھریلو نسخہ اب آسان انداز میں۔ دھونے سے پہلے لگائیں تاکہ کنگھی کرتے وقت بال کم ٹوٹیں۔", "سرخ پیاز کا عرق|کلونجی کا تیل|ہلکی، تازہ خوشبو"],
    ar: ["زيت البصل والحبة السوداء للشعر", "مزيج تقليدي لشعر أقل تساقطًا عند التمشيط.", "خلاصة البصل الأحمر مع زيت الحبة السوداء وجوز الهند، وصفة منزلية مفضلة بطريقة سهلة. يُستخدم قبل الغسل للمساعدة على تقليل تكسّر الشعر عند التمشيط.", "خلاصة البصل الأحمر|زيت الحبة السوداء|رائحة خفيفة منعشة"],
    es: ["Aceite Capilar de Cebolla y Comino Negro", "Una mezcla clásica para que caiga menos cabello al peinarte.", "Extracto de cebolla roja con aceite de comino negro y coco, el remedio casero de siempre en versión fácil. Úsalo antes del lavado para reducir la rotura al peinar.", "Extracto de cebolla roja|Aceite de comino negro (kalonji)|Aroma suave y fresco"] },
  { slug: "cold-pressed-coconut-oil", group: "oil", ml: 500, price: 890, img: ["coconut-oil"],
    en: ["Cold-Pressed Coconut Oil", "Pure coconut oil for soft, easy-to-comb hair.", "Single-ingredient virgin coconut oil, cold-pressed to keep its natural scent. Warm a little between your palms and smooth over lengths and ends before washing.", "100% virgin coconut oil|Cold-pressed, unrefined|For hair and scalp"],
    ur: ["کولڈ پریسڈ ناریل کا تیل", "نرم اور آسانی سے سلجھنے والے بالوں کے لیے خالص ناریل کا تیل۔", "صرف ایک جز: ورجن ناریل کا تیل، قدرتی خوشبو برقرار رکھنے کے لیے کولڈ پریسڈ۔ تھوڑا سا ہتھیلیوں میں گرم کریں اور دھونے سے پہلے بالوں کی لمبائی اور سروں پر لگائیں۔", "100% ورجن ناریل کا تیل|کولڈ پریسڈ، غیر ریفائنڈ|بالوں اور سر کی جلد کے لیے"],
    ar: ["زيت جوز الهند المعصور على البارد", "زيت جوز هند نقي لشعر ناعم سهل التمشيط.", "زيت جوز هند بكر بمكوّن واحد، معصور على البارد ليحتفظ برائحته الطبيعية. يُدفّأ قليل منه بين الكفين ويوزَّع على أطوال الشعر وأطرافه قبل الغسل.", "زيت جوز هند بكر 100%|معصور على البارد وغير مكرر|للشعر وفروة الرأس"],
    es: ["Aceite de Coco Prensado en Frío", "Aceite de coco puro para un cabello suave y fácil de peinar.", "Aceite de coco virgen de un solo ingrediente, prensado en frío para conservar su aroma natural. Calienta un poco entre las palmas y aplícalo en medios y puntas antes del lavado.", "100% aceite de coco virgen|Prensado en frío, sin refinar|Para cabello y cuero cabelludo"] },
  { slug: "pure-castor-oil", group: "oil", ml: 100, price: 420, img: ["castor-oil"],
    en: ["Pure Castor Oil", "Thick, rich castor oil for edges, brows and lashes.", "Cold-pressed castor oil with nothing added. Apply a few drops to thin edges or mix with a lighter oil for a weekly scalp massage.", "100% cold-pressed castor oil|Rich, thick texture|Glass dropper bottle"],
    ur: ["خالص کیسٹر آئل", "کناروں، بھنوؤں اور پلکوں کے لیے گاڑھا کیسٹر آئل۔", "کولڈ پریسڈ کیسٹر آئل، بغیر کسی ملاوٹ کے۔ پتلے کناروں پر چند قطرے لگائیں یا ہفتہ وار مالش کے لیے کسی ہلکے تیل میں ملا لیں۔", "100% کولڈ پریسڈ کیسٹر آئل|گاڑھا اور بھرپور|شیشے کی ڈراپر بوتل"],
    ar: ["زيت الخروع النقي", "زيت خروع كثيف وغني لحواف الشعر والحواجب والرموش.", "زيت خروع معصور على البارد دون أي إضافات. توضع بضع قطرات على الحواف الخفيفة أو يُمزج بزيت أخف لتدليك أسبوعي لفروة الرأس.", "زيت خروع معصور على البارد 100%|قوام كثيف وغني|زجاجة بقطّارة"],
    es: ["Aceite de Ricino Puro", "Aceite de ricino denso y rico para entradas, cejas y pestañas.", "Aceite de ricino prensado en frío sin nada añadido. Aplica unas gotas en las entradas o mézclalo con un aceite más ligero para un masaje semanal.", "100% aceite de ricino prensado en frío|Textura densa y rica|Frasco de vidrio con gotero"] },
  { slug: "amla-bhringraj-hair-oil", group: "oil", ml: 200, price: 620, img: ["amla", "bhringraj"],
    en: ["Amla & Bhringraj Hair Oil", "Two traditional herbs for dark, glossy-looking hair.", "Amla and bhringraj slow-cooked in sesame oil the traditional way. Leave on for an hour or overnight, then wash for hair that looks deeper in colour and shine.", "Amla and bhringraj|Slow-cooked in sesame oil|Traditional recipe"],
    ur: ["آملہ اور بھرنگراج ہیئر آئل", "گہرے اور چمکدار نظر آنے والے بالوں کے لیے دو روایتی جڑی بوٹیاں۔", "آملہ اور بھرنگراج روایتی طریقے سے تل کے تیل میں دھیمی آنچ پر پکائے گئے۔ ایک گھنٹہ یا رات بھر لگا رہنے دیں، پھر دھو لیں تاکہ بالوں کا رنگ اور چمک گہری نظر آئے۔", "آملہ اور بھرنگراج|تل کے تیل میں دھیمی آنچ پر تیار|روایتی نسخہ"],
    ar: ["زيت الأملا والبرينغراج للشعر", "عشبتان تقليديتان لشعر داكن لامع المظهر.", "الأملا والبرينغراج مطهوّان ببطء في زيت السمسم بالطريقة التقليدية. يُترك ساعة أو طوال الليل ثم يُغسل، لشعر يبدو أعمق لونًا وأكثر لمعانًا.", "الأملا والبرينغراج|مطهو ببطء في زيت السمسم|وصفة تقليدية"],
    es: ["Aceite Capilar de Amla y Bhringraj", "Dos hierbas tradicionales para un cabello de aspecto oscuro y brillante.", "Amla y bhringraj cocidos a fuego lento en aceite de sésamo, a la manera tradicional. Déjalo una hora o toda la noche y lava para un cabello con más color y brillo.", "Amla y bhringraj|Cocido a fuego lento en aceite de sésamo|Receta tradicional"] },
  { slug: "sweet-almond-badam-oil", group: "oil", ml: 120, price: 550, img: ["badam-oil"],
    en: ["Sweet Almond (Badam) Oil", "Light badam oil for smooth, soft hair.", "Pure sweet almond oil that sinks in quickly without weighing hair down. Use a few drops on dry ends, or massage into the scalp before bed.", "100% sweet almond oil|Light and quick to absorb|Good for dry ends"],
    ur: ["خالص بادام روغن", "ملائم اور نرم بالوں کے لیے ہلکا بادام کا تیل۔", "خالص میٹھے بادام کا تیل جو جلد جذب ہو جاتا ہے اور بالوں کو بھاری نہیں کرتا۔ خشک سروں پر چند قطرے لگائیں یا سونے سے پہلے سر کی جلد پر مالش کریں۔", "100% میٹھے بادام کا تیل|ہلکا اور جلد جذب ہونے والا|خشک سروں کے لیے بہترین"],
    ar: ["زيت اللوز الحلو", "زيت لوز خفيف لشعر ناعم وأملس.", "زيت لوز حلو نقي يتغلغل بسرعة دون أن يُثقل الشعر. بضع قطرات على الأطراف الجافة، أو تدليك لفروة الرأس قبل النوم.", "زيت لوز حلو 100%|خفيف وسريع الامتصاص|مناسب للأطراف الجافة"],
    es: ["Aceite de Almendras Dulces (Badam)", "Aceite de almendra ligero para un cabello suave y liso.", "Aceite de almendras dulces puro que se absorbe rápido sin apelmazar. Usa unas gotas en las puntas secas o masajea el cuero cabelludo antes de dormir.", "100% aceite de almendras dulces|Ligero y de rápida absorción|Ideal para puntas secas"] },
  { slug: "kalonji-black-seed-oil", group: "oil", ml: 100, price: 520, img: ["kalonji-oil"],
    en: ["Kalonji Black Seed Oil", "Cold-pressed kalonji for a calm, cared-for scalp.", "Pure black seed oil, cold-pressed from whole kalonji seeds. Mix a few drops into your usual hair oil or apply to the scalp before washing.", "100% kalonji seed oil|Cold-pressed|Warm, earthy scent"],
    ur: ["کلونجی کا تیل", "پرسکون اور صحت مند سر کی جلد کے لیے کولڈ پریسڈ کلونجی۔", "ثابت کلونجی کے بیجوں سے کولڈ پریسڈ خالص تیل۔ اپنے عام ہیئر آئل میں چند قطرے ملائیں یا دھونے سے پہلے سر کی جلد پر لگائیں۔", "100% کلونجی کے بیجوں کا تیل|کولڈ پریسڈ|گرم، مٹی جیسی خوشبو"],
    ar: ["زيت الحبة السوداء", "حبة سوداء معصورة على البارد لفروة رأس هادئة ومعتنى بها.", "زيت حبة سوداء نقي معصور على البارد من البذور الكاملة. تُمزج بضع قطرات مع زيت الشعر المعتاد أو يوضع على فروة الرأس قبل الغسل.", "زيت بذور الحبة السوداء 100%|معصور على البارد|رائحة دافئة ترابية"],
    es: ["Aceite de Comino Negro (Kalonji)", "Kalonji prensado en frío para un cuero cabelludo tranquilo y cuidado.", "Aceite puro de comino negro, prensado en frío de semillas enteras. Mezcla unas gotas con tu aceite habitual o aplícalo en el cuero cabelludo antes del lavado.", "100% aceite de semilla de kalonji|Prensado en frío|Aroma cálido y terroso"] },
  { slug: "argan-jojoba-repair-oil", group: "oil", ml: 50, price: 950, img: ["oil-texture"],
    en: ["Argan & Jojoba Repair Oil", "A few drops for frizz-free, glossy ends.", "Moroccan argan and golden jojoba oil with Vitamin E. Smooth two or three drops through damp or dry hair to tame frizz and add shine.", "Argan and jojoba oil|Vitamin E|Silicone-free shine"],
    ur: ["آرگن اور جوجوبا ریپیئر آئل", "بے قابو بالوں سے پاک، چمکدار سروں کے لیے چند قطرے۔", "مراکشی آرگن اور سنہری جوجوبا کا تیل وٹامن ای کے ساتھ۔ گیلے یا خشک بالوں پر دو تین قطرے لگائیں تاکہ بال سنور جائیں اور چمک آ جائے۔", "آرگن اور جوجوبا کا تیل|وٹامن ای|سلیکون کے بغیر چمک"],
    ar: ["زيت الأرغان والجوجوبا المُصلح", "بضع قطرات لأطراف لامعة بلا تجعّد.", "زيت الأرغان المغربي وزيت الجوجوبا الذهبي مع فيتامين E. توزَّع قطرتان أو ثلاث على الشعر الرطب أو الجاف لتهدئة التجعّد وإضافة اللمعان.", "زيت الأرغان والجوجوبا|فيتامين E|لمعان بدون سيليكون"],
    es: ["Aceite Reparador de Argán y Jojoba", "Unas gotas para puntas brillantes y sin frizz.", "Aceite de argán marroquí y jojoba dorada con vitamina E. Aplica dos o tres gotas en el cabello húmedo o seco para controlar el frizz y dar brillo.", "Aceites de argán y jojoba|Vitamina E|Brillo sin siliconas"] },
  { slug: "hibiscus-methi-hair-oil", group: "oil", ml: 200, price: 590, img: ["methi-seeds", "oil-texture"],
    en: ["Hibiscus & Methi Hair Oil", "Flower and seed for soft, bouncy hair.", "Hibiscus petals and methi (fenugreek) seeds infused in coconut oil. Leave on for at least an hour before washing for softer, more manageable hair.", "Hibiscus petals|Methi (fenugreek) seeds|Coconut oil base"],
    ur: ["گڑہل اور میتھی ہیئر آئل", "نرم اور اچھلتے بالوں کے لیے پھول اور بیج۔", "گڑہل کی پتیاں اور میتھی دانہ ناریل کے تیل میں بھگو کر تیار کیا گیا۔ دھونے سے پہلے کم از کم ایک گھنٹہ لگا رہنے دیں تاکہ بال نرم اور قابو میں رہیں۔", "گڑہل کی پتیاں|میتھی دانہ|ناریل کے تیل کی بنیاد"],
    ar: ["زيت الكركديه والحلبة للشعر", "زهرة وبذرة لشعر ناعم مفعم بالحيوية.", "بتلات الكركديه وبذور الحلبة منقوعة في زيت جوز الهند. يُترك ساعة على الأقل قبل الغسل لشعر أنعم وأسهل في التصفيف.", "بتلات الكركديه|بذور الحلبة|أساس من زيت جوز الهند"],
    es: ["Aceite Capilar de Hibisco y Fenogreco", "Flor y semilla para un cabello suave y con cuerpo.", "Pétalos de hibisco y semillas de fenogreco (methi) en aceite de coco. Déjalo al menos una hora antes del lavado para un cabello más suave y manejable.", "Pétalos de hibisco|Semillas de fenogreco (methi)|Base de aceite de coco"] },
  // Shampoos
  { slug: "herbal-anti-hair-fall-shampoo", group: "shampoo", ml: 250, price: 850, img: ["ritual", "bhringraj"],
    en: ["Herbal Anti Hair Fall Shampoo", "Gentle cleansing that is kind to fragile hair.", "A mild, sulphate-free wash with amla, bhringraj and rosemary. Cleans away oil and dust without stripping, so hair breaks less when you comb it.", "Sulphate-free|Amla, bhringraj and rosemary|Daily use"],
    ur: ["ہربل اینٹی ہیئر فال شیمپو", "کمزور بالوں کے لیے نرم صفائی۔", "آملہ، بھرنگراج اور روزمیری والا ہلکا، سلفیٹ سے پاک شیمپو۔ بالوں کو خشک کیے بغیر تیل اور گرد صاف کرتا ہے، تاکہ کنگھی کرتے وقت بال کم ٹوٹیں۔", "سلفیٹ سے پاک|آملہ، بھرنگراج اور روزمیری|روزانہ استعمال کے لیے"],
    ar: ["شامبو عشبي ضد تساقط الشعر", "تنظيف لطيف يرفق بالشعر الضعيف.", "غسول لطيف خالٍ من الكبريتات مع الأملا والبرينغراج وإكليل الجبل. يزيل الزيوت والغبار دون تجفيف، فيقل تكسّر الشعر عند تمشيطه.", "خالٍ من الكبريتات|الأملا والبرينغراج وإكليل الجبل|للاستخدام اليومي"],
    es: ["Champú Herbal Anticaída", "Una limpieza suave que cuida el cabello frágil.", "Un champú suave sin sulfatos con amla, bhringraj y romero. Limpia grasa y polvo sin resecar, para que el cabello se rompa menos al peinarlo.", "Sin sulfatos|Amla, bhringraj y romero|Uso diario"] },
  { slug: "reetha-shikakai-shampoo", group: "shampoo", ml: 300, price: 780, img: ["ritual"],
    en: ["Reetha & Shikakai Natural Shampoo", "The traditional soap nut wash, ready to use.", "Reetha (soap nut), shikakai and amla, the cleansers our grandmothers trusted, in an easy liquid. A low, natural lather that leaves hair soft and clean.", "Reetha, shikakai and amla|Natural, low lather|No added colour"],
    ur: ["ریٹھا اور سکاکائی نیچرل شیمپو", "روایتی ریٹھے کا شیمپو، استعمال کے لیے تیار۔", "ریٹھا، سکاکائی اور آملہ، وہ صفائی جس پر ہماری نانیاں دادیاں بھروسا کرتی تھیں، اب آسان مائع شکل میں۔ ہلکی قدرتی جھاگ جو بالوں کو نرم اور صاف چھوڑتی ہے۔", "ریٹھا، سکاکائی اور آملہ|قدرتی، ہلکی جھاگ|کوئی مصنوعی رنگ نہیں"],
    ar: ["شامبو الريثا والشيكاكاي الطبيعي", "غسول جوز الصابون التقليدي، جاهز للاستخدام.", "الريثا (جوز الصابون) والشيكاكاي والأملا، منظفات وثقت بها جداتنا، في سائل سهل الاستخدام. رغوة طبيعية خفيفة تترك الشعر ناعمًا ونظيفًا.", "الريثا والشيكاكاي والأملا|رغوة طبيعية خفيفة|بدون ألوان مضافة"],
    es: ["Champú Natural de Reetha y Shikakai", "El lavado tradicional con nuez de jabón, listo para usar.", "Reetha (nuez de jabón), shikakai y amla, los limpiadores de nuestras abuelas, en un líquido fácil de usar. Una espuma natural y suave que deja el cabello limpio y suave.", "Reetha, shikakai y amla|Espuma natural y suave|Sin colorantes añadidos"] },
  { slug: "onion-kalonji-shampoo", group: "shampoo", ml: 250, price: 820, img: ["kalonji-oil", "ritual"],
    en: ["Onion & Kalonji Shampoo", "The partner to our onion oil, for a fuller look.", "Red onion extract and kalonji oil in a gentle, sulphate-free base. Use after an oil treatment to wash it out cleanly and keep hair looking full.", "Red onion extract|Kalonji oil|Sulphate-free"],
    ur: ["پیاز اور کلونجی شیمپو", "پیاز کے تیل کا ساتھی، گھنے بالوں کے لیے۔", "سرخ پیاز کا عرق اور کلونجی کا تیل نرم، سلفیٹ سے پاک بنیاد میں۔ تیل لگانے کے بعد اسے اچھی طرح دھونے اور بالوں کو گھنا دکھانے کے لیے استعمال کریں۔", "سرخ پیاز کا عرق|کلونجی کا تیل|سلفیٹ سے پاک"],
    ar: ["شامبو البصل والحبة السوداء", "رفيق زيت البصل، لمظهر أكثف.", "خلاصة البصل الأحمر وزيت الحبة السوداء في تركيبة لطيفة خالية من الكبريتات. يُستخدم بعد علاج الزيت لغسله بنظافة والحفاظ على مظهر الشعر الكثيف.", "خلاصة البصل الأحمر|زيت الحبة السوداء|خالٍ من الكبريتات"],
    es: ["Champú de Cebolla y Kalonji", "El compañero de nuestro aceite de cebolla, para un aspecto más denso.", "Extracto de cebolla roja y aceite de kalonji en una base suave sin sulfatos. Úsalo tras un tratamiento con aceite para retirarlo bien y mantener el cabello con cuerpo.", "Extracto de cebolla roja|Aceite de kalonji|Sin sulfatos"] },
  { slug: "tea-tree-anti-dandruff-shampoo", group: "shampoo", ml: 250, price: 880, img: ["ritual", "tez-pat"],
    en: ["Tea Tree Anti-Dandruff Shampoo", "Clears flakes and leaves the scalp feeling fresh.", "Tea tree, neem and a touch of peppermint to wash away visible flakes and itch-causing build-up. Leave the lather on for two minutes before rinsing.", "Tea tree and neem|Cooling peppermint|Helps remove visible flakes"],
    ur: ["ٹی ٹری اینٹی ڈینڈرف شیمپو", "خشکی صاف کرے اور سر کو تازگی دے۔", "ٹی ٹری، نیم اور تھوڑا سا پیپرمنٹ، نظر آنے والی خشکی اور خارش پیدا کرنے والی تہہ کو دھونے کے لیے۔ دھونے سے پہلے جھاگ کو دو منٹ لگا رہنے دیں۔", "ٹی ٹری اور نیم|ٹھنڈک دینے والا پیپرمنٹ|نظر آنے والی خشکی دور کرنے میں مددگار"],
    ar: ["شامبو شجرة الشاي ضد القشرة", "يزيل القشرة ويترك فروة الرأس منتعشة.", "شجرة الشاي والنيم مع لمسة من النعناع لإزالة القشرة الظاهرة والتراكمات المسببة للحكة. تُترك الرغوة دقيقتين قبل الشطف.", "شجرة الشاي والنيم|نعناع منعش|يساعد على إزالة القشرة الظاهرة"],
    es: ["Champú Anticaspa de Árbol de Té", "Elimina la caspa y deja el cuero cabelludo fresco.", "Árbol de té, neem y un toque de menta para eliminar la caspa visible y los residuos que causan picor. Deja actuar la espuma dos minutos antes de aclarar.", "Árbol de té y neem|Menta refrescante|Ayuda a eliminar la caspa visible"] },
  { slug: "aloe-vera-gentle-shampoo", group: "shampoo", ml: 400, price: 950, img: ["ritual"],
    en: ["Aloe Vera Gentle Shampoo", "A soft, everyday wash for the whole family.", "Aloe vera and a little coconut-based cleanser for a wash that is mild enough to use every day. A good choice for dry or sensitive scalps.", "Aloe vera|Coconut-based cleanser|Family size"],
    ur: ["ایلو ویرا جینٹل شیمپو", "پورے گھر کے لیے نرم، روزمرہ کا شیمپو۔", "ایلو ویرا اور ناریل سے بنا ہلکا صفائی والا جز، اتنا نرم کہ روزانہ استعمال ہو سکے۔ خشک یا حساس سر کی جلد کے لیے اچھا انتخاب۔", "ایلو ویرا|ناریل سے بنا صفائی کا جز|فیملی سائز"],
    ar: ["شامبو الصبار اللطيف", "غسول يومي لطيف لكل أفراد العائلة.", "الصبار مع منظف لطيف من جوز الهند لغسول معتدل يناسب الاستخدام اليومي. خيار جيد لفروة الرأس الجافة أو الحساسة.", "الصبار|منظف من جوز الهند|حجم عائلي"],
    es: ["Champú Suave de Aloe Vera", "Un lavado suave de uso diario para toda la familia.", "Aloe vera y un limpiador suave derivado del coco, tan delicado que puedes usarlo a diario. Buena opción para cueros cabelludos secos o sensibles.", "Aloe vera|Limpiador derivado del coco|Tamaño familiar"] },
  // Conditioners
  { slug: "argan-smoothing-conditioner", group: "conditioner", ml: 250, price: 820, img: ["oil-texture", "ritual"],
    en: ["Argan Smoothing Conditioner", "Detangles in seconds and calms frizz.", "A creamy conditioner with argan oil and shea butter. Apply to lengths after shampoo, leave for two minutes and rinse for smooth, easy-to-comb hair.", "Argan oil and shea butter|Instant detangling|Silicone-free"],
    ur: ["آرگن اسموتھنگ کنڈیشنر", "سیکنڈوں میں بال سلجھائے اور روکھاپن کم کرے۔", "آرگن آئل اور شیا بٹر والا کریمی کنڈیشنر۔ شیمپو کے بعد بالوں کی لمبائی پر لگائیں، دو منٹ رکھیں اور دھو لیں تاکہ بال ملائم اور آسانی سے سلجھ جائیں۔", "آرگن آئل اور شیا بٹر|فوری سلجھاؤ|سلیکون سے پاک"],
    ar: ["بلسم الأرغان المنعّم", "يفك التشابك في ثوانٍ ويهدئ التجعّد.", "بلسم كريمي بزيت الأرغان وزبدة الشيا. يوضع على أطوال الشعر بعد الشامبو ويُترك دقيقتين ثم يُشطف لشعر أملس سهل التمشيط.", "زيت الأرغان وزبدة الشيا|فك فوري للتشابك|خالٍ من السيليكون"],
    es: ["Acondicionador Alisador de Argán", "Desenreda en segundos y calma el frizz.", "Un acondicionador cremoso con aceite de argán y manteca de karité. Aplícalo en medios y puntas tras el champú, deja dos minutos y aclara para un cabello liso y fácil de peinar.", "Aceite de argán y manteca de karité|Desenredo al instante|Sin siliconas"] },
  { slug: "hibiscus-moisture-conditioner", group: "conditioner", ml: 250, price: 790, img: ["oil-texture"],
    en: ["Hibiscus Moisture Conditioner", "Moisture and bounce for dry, thirsty hair.", "Hibiscus flower and aloe vera in a light conditioner that softens without weighing hair down. Use after every wash.", "Hibiscus flower|Aloe vera|Light, rinse-out formula"],
    ur: ["گڑہل موئسچر کنڈیشنر", "خشک بالوں کے لیے نمی اور اچھال۔", "گڑہل کا پھول اور ایلو ویرا ایک ہلکے کنڈیشنر میں جو بالوں کو بھاری کیے بغیر نرم کرتا ہے۔ ہر بار دھونے کے بعد استعمال کریں۔", "گڑہل کا پھول|ایلو ویرا|ہلکا، دھل جانے والا فارمولا"],
    ar: ["بلسم الكركديه المرطّب", "ترطيب وحيوية للشعر الجاف العطِش.", "زهرة الكركديه والصبار في بلسم خفيف يليّن الشعر دون أن يُثقله. يُستخدم بعد كل غسلة.", "زهرة الكركديه|الصبار|تركيبة خفيفة تُشطف"],
    es: ["Acondicionador Hidratante de Hibisco", "Hidratación y cuerpo para el cabello seco.", "Flor de hibisco y aloe vera en un acondicionador ligero que suaviza sin apelmazar. Úsalo después de cada lavado.", "Flor de hibisco|Aloe vera|Fórmula ligera con aclarado"] },
  { slug: "coconut-milk-conditioner", group: "conditioner", ml: 300, price: 850, img: ["coconut-oil"],
    en: ["Coconut Milk Conditioner", "Rich coconut care for curly and thick hair.", "Coconut milk and coconut oil for deep softness, made for curly, wavy or thick hair. Comb through with your fingers and rinse after three minutes.", "Coconut milk and oil|For curly and thick hair|Rich, creamy texture"],
    ur: ["کوکونٹ ملک کنڈیشنر", "گھنگریالے اور گھنے بالوں کے لیے ناریل کی بھرپور نگہداشت۔", "ناریل کا دودھ اور ناریل کا تیل گہری نرمی کے لیے، گھنگریالے، لہریے یا گھنے بالوں کے لیے بنایا گیا۔ انگلیوں سے سلجھائیں اور تین منٹ بعد دھو لیں۔", "ناریل کا دودھ اور تیل|گھنگریالے اور گھنے بالوں کے لیے|بھرپور، کریمی ساخت"],
    ar: ["بلسم حليب جوز الهند", "عناية غنية بجوز الهند للشعر المجعد والكثيف.", "حليب جوز الهند وزيته لنعومة عميقة، مصمَّم للشعر المجعد أو المموج أو الكثيف. يوزَّع بالأصابع ويُشطف بعد ثلاث دقائق.", "حليب وزيت جوز الهند|للشعر المجعد والكثيف|قوام كريمي غني"],
    es: ["Acondicionador de Leche de Coco", "Cuidado intenso de coco para cabello rizado y grueso.", "Leche y aceite de coco para una suavidad profunda, pensado para cabello rizado, ondulado o grueso. Desenreda con los dedos y aclara a los tres minutos.", "Leche y aceite de coco|Para cabello rizado y grueso|Textura cremosa y rica"] },
  // Serums
  { slug: "rosemary-peppermint-hair-serum", group: "serum", ml: 50, price: 1250, img: ["rosemary"],
    en: ["Rosemary & Peppermint Scalp Serum", "A cooling, no-rinse serum for the roots.", "A light, water-based serum with rosemary and peppermint. Apply a few drops along your partings at night and massage in. No need to wash out.", "Rosemary and peppermint|No-rinse, non-greasy|Dropper for the roots"],
    ur: ["روزمیری اور پیپرمنٹ اسکالپ سیرم", "جڑوں کے لیے ٹھنڈک دینے والا، بغیر دھوئے استعمال ہونے والا سیرم۔", "روزمیری اور پیپرمنٹ والا ہلکا، پانی پر مبنی سیرم۔ رات کو مانگ کے ساتھ چند قطرے لگائیں اور مالش کریں۔ دھونے کی ضرورت نہیں۔", "روزمیری اور پیپرمنٹ|بغیر دھوئے، چکنائی سے پاک|جڑوں کے لیے ڈراپر"],
    ar: ["سيروم فروة الرأس بإكليل الجبل والنعناع", "سيروم منعش للجذور لا يحتاج إلى شطف.", "سيروم خفيف مائي القوام بإكليل الجبل والنعناع. توضع بضع قطرات على مفارق الشعر ليلًا مع التدليك. لا حاجة إلى الشطف.", "إكليل الجبل والنعناع|بدون شطف وغير دهني|قطّارة للجذور"],
    es: ["Sérum Capilar de Romero y Menta", "Un sérum refrescante para las raíces que no se aclara.", "Un sérum ligero a base de agua con romero y menta. Aplica unas gotas en las rayas por la noche y masajea. No hace falta aclarar.", "Romero y menta|Sin aclarado, no graso|Gotero para las raíces"] },
  { slug: "argan-frizz-control-serum", group: "serum", ml: 100, price: 990, img: ["oil-texture"],
    en: ["Argan Frizz Control Serum", "Smooth, shiny hair in humid weather.", "Argan and camellia oils in a silky serum that tames frizz and flyaways. Use on damp hair before drying or on dry hair to finish.", "Argan and camellia oil|Controls frizz and flyaways|Heat-styling friendly"],
    ur: ["آرگن فریز کنٹرول سیرم", "نم موسم میں بھی ملائم، چمکدار بال۔", "آرگن اور کیمیلیا کا تیل ایک ریشمی سیرم میں جو بکھرے اور روکھے بالوں کو قابو کرتا ہے۔ سکھانے سے پہلے گیلے بالوں پر یا آخر میں خشک بالوں پر لگائیں۔", "آرگن اور کیمیلیا کا تیل|بکھرے بالوں کو قابو کرے|ہیٹ اسٹائلنگ کے ساتھ موزوں"],
    ar: ["سيروم الأرغان للتحكم بالتجعّد", "شعر أملس لامع في الطقس الرطب.", "زيتا الأرغان والكاميليا في سيروم حريري يهدئ التجعّد والشعيرات المتطايرة. يوضع على الشعر الرطب قبل التجفيف أو على الشعر الجاف كلمسة أخيرة.", "زيت الأرغان والكاميليا|يتحكم بالتجعّد والشعيرات المتطايرة|مناسب للتصفيف بالحرارة"],
    es: ["Sérum Antifrizz de Argán", "Cabello liso y brillante incluso con humedad.", "Aceites de argán y camelia en un sérum sedoso que controla el frizz y los pelos sueltos. Úsalo en el cabello húmedo antes de secar o en seco para terminar.", "Aceites de argán y camelia|Controla el frizz|Apto para herramientas de calor"] },
  { slug: "onion-hair-serum", group: "serum", ml: 50, price: 1100, img: ["kalonji-oil"],
    en: ["Onion Hair Serum", "All the care of onion, none of the smell.", "Red onion extract with pea sprout extract and a fresh scent, in a light serum you leave on. Apply to the scalp every evening.", "Red onion extract|Pea sprout extract|Fresh scent, leave-on"],
    ur: ["اونین ہیئر سیرم", "پیاز کی پوری نگہداشت، بغیر بو کے۔", "سرخ پیاز کا عرق اور مٹر کے انکروں کا عرق تازہ خوشبو کے ساتھ، ایک ہلکے سیرم میں جو لگا رہنے دیا جاتا ہے۔ ہر شام سر کی جلد پر لگائیں۔", "سرخ پیاز کا عرق|مٹر کے انکروں کا عرق|تازہ خوشبو، دھونے کی ضرورت نہیں"],
    ar: ["سيروم البصل للشعر", "كل عناية البصل دون رائحته.", "خلاصة البصل الأحمر مع خلاصة براعم البازلاء ورائحة منعشة، في سيروم خفيف لا يُشطف. يوضع على فروة الرأس كل مساء.", "خلاصة البصل الأحمر|خلاصة براعم البازلاء|رائحة منعشة، بدون شطف"],
    es: ["Sérum Capilar de Cebolla", "Todo el cuidado de la cebolla, sin el olor.", "Extracto de cebolla roja con extracto de brotes de guisante y un aroma fresco, en un sérum ligero sin aclarado. Aplícalo en el cuero cabelludo cada noche.", "Extracto de cebolla roja|Extracto de brotes de guisante|Aroma fresco, sin aclarado"] },
  { slug: "rice-water-shine-serum", group: "serum", ml: 75, price: 890, img: ["oil-texture"],
    en: ["Rice Water Shine Serum", "Glass-like shine from fermented rice water.", "Fermented rice water with a touch of almond oil for strong, glossy lengths. Smooth through mid-lengths and ends after washing.", "Fermented rice water|Almond oil|Lightweight shine"],
    ur: ["رائس واٹر شائن سیرم", "خمیر شدہ چاول کے پانی سے شیشے جیسی چمک۔", "خمیر شدہ چاول کا پانی اور تھوڑا سا بادام کا تیل مضبوط، چمکدار بالوں کے لیے۔ دھونے کے بعد بالوں کے درمیان اور سروں پر لگائیں۔", "خمیر شدہ چاول کا پانی|بادام کا تیل|ہلکی چمک"],
    ar: ["سيروم ماء الأرز للمعان", "لمعان زجاجي من ماء الأرز المخمّر.", "ماء الأرز المخمّر مع لمسة من زيت اللوز لأطوال قوية لامعة. يوزَّع على منتصف الشعر وأطرافه بعد الغسل.", "ماء الأرز المخمّر|زيت اللوز|لمعان خفيف"],
    es: ["Sérum de Brillo con Agua de Arroz", "Brillo efecto cristal con agua de arroz fermentada.", "Agua de arroz fermentada con un toque de aceite de almendra para unos largos fuertes y brillantes. Aplícalo en medios y puntas después del lavado.", "Agua de arroz fermentada|Aceite de almendra|Brillo ligero"] },
  // Hair masks
  { slug: "henna-amla-hair-mask", group: "mask", ml: 200, price: 750, img: ["mehndi-leaves", "amla"],
    en: ["Henna & Amla Hair Mask", "A colourless henna mask for thicker-feeling hair.", "Neutral (colourless) henna, amla and yogurt powder in a ready cream. Apply for 20 minutes once a week for hair that feels thicker and looks glossy.", "Colourless henna|Amla|No staining"],
    ur: ["مہندی اور آملہ ہیئر ماسک", "گھنے محسوس ہونے والے بالوں کے لیے بے رنگ مہندی کا ماسک۔", "بے رنگ مہندی، آملہ اور دہی کا پاؤڈر تیار کریم میں۔ ہفتے میں ایک بار 20 منٹ لگائیں تاکہ بال گھنے محسوس ہوں اور چمکدار نظر آئیں۔", "بے رنگ مہندی|آملہ|رنگ نہیں چڑھاتا"],
    ar: ["قناع الحناء والأملا للشعر", "قناع حناء عديم اللون لشعر أكثف ملمسًا.", "حناء محايدة (عديمة اللون) وأملا ومسحوق اللبن في كريم جاهز. يوضع 20 دقيقة مرة أسبوعيًا لشعر أكثف ملمسًا وأكثر لمعانًا.", "حناء عديمة اللون|الأملا|لا يصبغ الشعر"],
    es: ["Mascarilla de Henna y Amla", "Una mascarilla de henna incolora para un cabello con más cuerpo.", "Henna neutra (incolora), amla y yogur en polvo en una crema lista para usar. Aplícala 20 minutos una vez por semana para un cabello con más cuerpo y brillo.", "Henna incolora|Amla|No tiñe"] },
  { slug: "shea-deep-repair-mask", group: "mask", ml: 250, price: 1150, img: ["ritual"],
    en: ["Shea Butter Deep Repair Mask", "Intense care for dry, coloured or heat-styled hair.", "Shea butter, argan oil and plant protein in a thick, rich mask. Leave on for 10 minutes once a week to soften rough, damaged ends.", "Shea butter and argan oil|Plant protein|For dry and damaged hair"],
    ur: ["شیا بٹر ڈیپ ریپیئر ماسک", "خشک، رنگے ہوئے یا ہیٹ سے متاثرہ بالوں کے لیے بھرپور نگہداشت۔", "شیا بٹر، آرگن آئل اور پودوں کا پروٹین ایک گاڑھے، بھرپور ماسک میں۔ ہفتے میں ایک بار 10 منٹ لگا رہنے دیں تاکہ روکھے، خراب سرے نرم ہو جائیں۔", "شیا بٹر اور آرگن آئل|پودوں کا پروٹین|خشک اور خراب بالوں کے لیے"],
    ar: ["قناع زبدة الشيا للإصلاح العميق", "عناية مكثفة للشعر الجاف أو المصبوغ أو المصفف بالحرارة.", "زبدة الشيا وزيت الأرغان وبروتين نباتي في قناع كثيف غني. يُترك 10 دقائق مرة أسبوعيًا لتليين الأطراف الخشنة التالفة.", "زبدة الشيا وزيت الأرغان|بروتين نباتي|للشعر الجاف والتالف"],
    es: ["Mascarilla Reparadora de Karité", "Cuidado intenso para cabello seco, teñido o con calor.", "Manteca de karité, aceite de argán y proteína vegetal en una mascarilla densa y rica. Déjala 10 minutos una vez por semana para suavizar las puntas ásperas y dañadas.", "Manteca de karité y aceite de argán|Proteína vegetal|Para cabello seco y dañado"] },
  { slug: "methi-yogurt-protein-mask", group: "mask", ml: 200, price: 850, img: ["methi-seeds"],
    en: ["Methi & Yogurt Protein Mask", "The kitchen-cupboard mask, without the mess.", "Methi (fenugreek) and yogurt, a favourite home mask, in a smooth cream. Leave on for 15 minutes before shampoo to help hair feel stronger.", "Methi (fenugreek)|Yogurt|Ready to use"],
    ur: ["میتھی اور دہی پروٹین ماسک", "باورچی خانے والا ماسک، بغیر جھنجھٹ کے۔", "میتھی اور دہی، پسندیدہ گھریلو ماسک، ایک ملائم کریم میں۔ شیمپو سے پہلے 15 منٹ لگا رہنے دیں تاکہ بال مضبوط محسوس ہوں۔", "میتھی|دہی|استعمال کے لیے تیار"],
    ar: ["قناع البروتين بالحلبة واللبن", "قناع المطبخ المفضّل دون فوضى.", "الحلبة واللبن، القناع المنزلي المحبوب، في كريم ناعم. يُترك 15 دقيقة قبل الشامبو ليبدو الشعر أقوى ملمسًا.", "الحلبة|اللبن|جاهز للاستخدام"],
    es: ["Mascarilla Proteica de Fenogreco y Yogur", "La mascarilla casera de siempre, sin desorden.", "Fenogreco (methi) y yogur, la mascarilla casera favorita, en una crema suave. Déjala 15 minutos antes del champú para un cabello que se sienta más fuerte.", "Fenogreco (methi)|Yogur|Lista para usar"] },
  { slug: "aloe-honey-hydrating-mask", group: "mask", ml: 200, price: 950, img: ["ritual"],
    en: ["Aloe & Honey Hydrating Mask", "A drink of water for dull, dry hair.", "Aloe vera, honey and glycerin to draw in moisture and bring back softness. Use after shampoo instead of conditioner once or twice a week.", "Aloe vera and honey|Deep moisture|Use in place of conditioner"],
    ur: ["ایلو اور شہد ہائیڈریٹنگ ماسک", "بے رونق، خشک بالوں کے لیے نمی کا گھونٹ۔", "ایلو ویرا، شہد اور گلیسرین نمی جذب کرنے اور نرمی واپس لانے کے لیے۔ ہفتے میں ایک یا دو بار شیمپو کے بعد کنڈیشنر کی جگہ استعمال کریں۔", "ایلو ویرا اور شہد|گہری نمی|کنڈیشنر کی جگہ استعمال کریں"],
    ar: ["قناع الصبار والعسل المرطّب", "رشفة ماء للشعر الباهت الجاف.", "الصبار والعسل والجلسرين لجذب الرطوبة واستعادة النعومة. يُستخدم بعد الشامبو بدلًا من البلسم مرة أو مرتين أسبوعيًا.", "الصبار والعسل|ترطيب عميق|بديل عن البلسم"],
    es: ["Mascarilla Hidratante de Aloe y Miel", "Un vaso de agua para el cabello seco y apagado.", "Aloe vera, miel y glicerina para atraer la hidratación y devolver la suavidad. Úsala tras el champú en lugar del acondicionador una o dos veces por semana.", "Aloe vera y miel|Hidratación profunda|En lugar del acondicionador"] },
  // Scalp care
  { slug: "rosemary-water-hair-mist", group: "scalp", ml: 150, price: 650, img: ["rosemary"],
    en: ["Rosemary Water Hair Mist", "A daily spritz for a fresh, cared-for scalp.", "Rosemary steeped in water with clove and a little aloe, in a fine mist. Spray on the scalp daily after washing or between washes. No oil, no residue.", "Rosemary and clove|Oil-free mist|Daily use"],
    ur: ["روزمیری واٹر ہیئر مسٹ", "تازہ اور صحت مند سر کی جلد کے لیے روزانہ کا اسپرے۔", "روزمیری اور لونگ کا پانی تھوڑے سے ایلو ویرا کے ساتھ، باریک اسپرے میں۔ روزانہ دھونے کے بعد یا دو دھلائیوں کے درمیان سر کی جلد پر اسپرے کریں۔ نہ تیل، نہ چکناہٹ۔", "روزمیری اور لونگ|تیل سے پاک اسپرے|روزانہ استعمال"],
    ar: ["رذاذ ماء إكليل الجبل للشعر", "رشة يومية لفروة رأس منتعشة ومعتنى بها.", "إكليل الجبل والقرنفل منقوعان في الماء مع قليل من الصبار، في رذاذ ناعم. يُرش على فروة الرأس يوميًا بعد الغسل أو بين الغسلات. بدون زيت ولا بقايا.", "إكليل الجبل والقرنفل|رذاذ خالٍ من الزيت|للاستخدام اليومي"],
    es: ["Bruma Capilar de Agua de Romero", "Un toque diario para un cuero cabelludo fresco y cuidado.", "Romero macerado en agua con clavo y un poco de aloe, en una bruma fina. Pulveriza el cuero cabelludo cada día tras el lavado o entre lavados. Sin aceite ni residuos.", "Romero y clavo|Bruma sin aceite|Uso diario"] },
  { slug: "rice-water-hair-rinse", group: "scalp", ml: 200, price: 600, img: ["oil-texture"],
    en: ["Rice Water Hair Rinse", "The age-old rinse for long, strong hair.", "Fermented rice water, ready to pour. After shampoo, pour over hair, leave for five minutes and rinse for smoother, stronger-feeling lengths.", "Fermented rice water|Pour-on rinse|For all hair types"],
    ur: ["رائس واٹر ہیئر رِنس", "لمبے، مضبوط بالوں کے لیے صدیوں پرانا طریقہ۔", "خمیر شدہ چاول کا پانی، ڈالنے کے لیے تیار۔ شیمپو کے بعد بالوں پر ڈالیں، پانچ منٹ رکھیں اور دھو لیں تاکہ بال ملائم اور مضبوط محسوس ہوں۔", "خمیر شدہ چاول کا پانی|بالوں پر ڈال کر استعمال|ہر قسم کے بالوں کے لیے"],
    ar: ["غسول ماء الأرز للشعر", "الغسول العريق لشعر طويل وقوي.", "ماء أرز مخمّر جاهز للسكب. بعد الشامبو يُسكب على الشعر ويُترك خمس دقائق ثم يُشطف لأطوال أنعم وأقوى ملمسًا.", "ماء الأرز المخمّر|غسول يُسكب على الشعر|لجميع أنواع الشعر"],
    es: ["Enjuague Capilar de Agua de Arroz", "El enjuague de siempre para un cabello largo y fuerte.", "Agua de arroz fermentada, lista para verter. Tras el champú, viértela sobre el cabello, deja cinco minutos y aclara para unos largos más suaves y fuertes.", "Agua de arroz fermentada|Enjuague para verter|Para todo tipo de cabello"] },
  { slug: "neem-tea-tree-scalp-tonic", group: "scalp", ml: 100, price: 780, img: ["tez-pat"],
    en: ["Neem & Tea Tree Scalp Tonic", "Calms an itchy, oily scalp between washes.", "Neem, tea tree and witch hazel in a cooling tonic with a nozzle for the roots. Apply to the scalp two to three times a week and massage in.", "Neem and tea tree|Witch hazel|Root nozzle"],
    ur: ["نیم اور ٹی ٹری اسکالپ ٹانک", "دو دھلائیوں کے بیچ خارش اور چکنی سر کی جلد کو سکون دے۔", "نیم، ٹی ٹری اور وچ ہیزل ایک ٹھنڈک دینے والے ٹانک میں، جڑوں کے لیے نوزل کے ساتھ۔ ہفتے میں دو سے تین بار سر کی جلد پر لگا کر مالش کریں۔", "نیم اور ٹی ٹری|وچ ہیزل|جڑوں کے لیے نوزل"],
    ar: ["تونر فروة الرأس بالنيم وشجرة الشاي", "يهدئ فروة الرأس الدهنية المثيرة للحكة بين الغسلات.", "النيم وشجرة الشاي والبندق الساحر في تونر منعش بفوهة للجذور. يوضع على فروة الرأس مرتين إلى ثلاث مرات أسبوعيًا مع التدليك.", "النيم وشجرة الشاي|البندق الساحر|فوهة للجذور"],
    es: ["Tónico Capilar de Neem y Árbol de Té", "Calma el cuero cabelludo graso y con picor entre lavados.", "Neem, árbol de té y hamamelis en un tónico refrescante con boquilla para las raíces. Aplícalo en el cuero cabelludo dos o tres veces por semana y masajea.", "Neem y árbol de té|Hamamelis|Boquilla para las raíces"] },
  // Leave-in and styling
  { slug: "flaxseed-aloe-hair-gel", group: "care", ml: 150, price: 650, img: ["alsi-oil"],
    en: ["Flaxseed & Aloe Hair Gel", "Soft hold for curls and waves, no crunch.", "Flaxseed (alsi) gel and aloe vera for defined curls and smooth edges. Scrunch into damp hair and let it air dry. Washes out easily.", "Flaxseed (alsi) gel|Aloe vera|Soft, flexible hold"],
    ur: ["السی اور ایلو ہیئر جیل", "گھنگریالے اور لہریے بالوں کے لیے نرم پکڑ، بغیر سختی کے۔", "السی کا جیل اور ایلو ویرا واضح گھنگریالے بالوں اور ملائم کناروں کے لیے۔ گیلے بالوں میں مٹھی سے دبا کر لگائیں اور خود سوکھنے دیں۔ آسانی سے دھل جاتا ہے۔", "السی کا جیل|ایلو ویرا|نرم، لچکدار پکڑ"],
    ar: ["جل بذور الكتان والصبار للشعر", "تثبيت ناعم للتجاعيد والتموجات دون خشونة.", "جل بذور الكتان والصبار لتجاعيد محددة وحواف ملساء. يُدعك في الشعر الرطب ويُترك ليجف طبيعيًا. يُغسل بسهولة.", "جل بذور الكتان|الصبار|تثبيت ناعم ومرن"],
    es: ["Gel Capilar de Linaza y Aloe", "Fijación suave para rizos y ondas, sin efecto cartón.", "Gel de linaza (alsi) y aloe vera para rizos definidos y bordes lisos. Aplícalo en el cabello húmedo con las manos y deja secar al aire. Se lava con facilidad.", "Gel de linaza (alsi)|Aloe vera|Fijación suave y flexible"] },
  { slug: "shea-coconut-leave-in-cream", group: "care", ml: 150, price: 890, img: ["coconut-oil"],
    en: ["Shea & Coconut Leave-in Cream", "All-day softness, no rinsing needed.", "Shea butter, coconut oil and aloe in a light cream that detangles and protects dry ends all day. Use a small amount on damp or dry hair.", "Shea butter and coconut oil|Leave-in, no rinse|Detangles and softens"],
    ur: ["شیا اور ناریل لیو اِن کریم", "سارا دن نرمی، دھونے کی ضرورت نہیں۔", "شیا بٹر، ناریل کا تیل اور ایلو ویرا ایک ہلکی کریم میں جو بال سلجھاتی ہے اور سارا دن خشک سروں کی حفاظت کرتی ہے۔ گیلے یا خشک بالوں پر تھوڑی سی لگائیں۔", "شیا بٹر اور ناریل کا تیل|لگا رہنے دیں، دھونے کی ضرورت نہیں|سلجھائے اور نرم کرے"],
    ar: ["كريم الشيا وجوز الهند بدون شطف", "نعومة طوال اليوم دون حاجة إلى الشطف.", "زبدة الشيا وزيت جوز الهند والصبار في كريم خفيف يفك التشابك ويحمي الأطراف الجافة طوال اليوم. تكفي كمية صغيرة على الشعر الرطب أو الجاف.", "زبدة الشيا وزيت جوز الهند|بدون شطف|يفك التشابك ويليّن"],
    es: ["Crema sin Aclarado de Karité y Coco", "Suavidad todo el día, sin aclarar.", "Manteca de karité, aceite de coco y aloe en una crema ligera que desenreda y protege las puntas secas todo el día. Usa una pequeña cantidad en el cabello húmedo o seco.", "Manteca de karité y aceite de coco|Sin aclarado|Desenreda y suaviza"] },
];
export function upgradeCatalog(db: Database) { addProducts(db); addSizeList(db); addUnits(db); addTexts(db, "seeded.buytexts", /^buy/); renameShop(db); }
// The shop page is now the Products page (/product). Texts that named the shop change in every language, unless they were already changed in admin.
const RENAMED: [string, string, string, string][] = [ // key, language, old value, new value
  ["page.ui.shop", "en", "Shop", "Products"], ["page.ui.shop", "ur", "خریداری", "پروڈکٹس"], ["page.ui.shop", "ar", "تسوّق", "المنتجات"], ["page.ui.shop", "es", "Tienda", "Productos"],
  ["page.shop.title", "en", "Shop our formulations", "Our Products"], ["page.shop.title", "ar", "تسوّق تركيباتنا", "منتجاتنا"], ["page.shop.title", "es", "Compra nuestras fórmulas", "Nuestros productos"],
  ["page.ui.keepShopping", "en", "Continue Shopping", "Browse Products"], ["page.ui.keepShopping", "ur", "خریداری جاری رکھیں", "پروڈکٹس دیکھیں"], ["page.ui.keepShopping", "ar", "متابعة التسوق", "تصفّح المنتجات"], ["page.ui.keepShopping", "es", "Seguir comprando", "Ver productos"],
  ["page.home.ctaButton", "en", "Shop Now", "View Products"], ["page.home.ctaButton", "ur", "ابھی خریدیں", "پروڈکٹس دیکھیں"], ["page.home.ctaButton", "ar", "تسوّق الآن", "تصفّح المنتجات"], ["page.home.ctaButton", "es", "Comprar ahora", "Ver productos"],
  ["page.home.heroCta", "en", "Shop Herbal Hair Oil", "Buy Herbal Hair Oil"], ["page.home.heroCta", "ar", "تسوّق زيت الشعر العشبي", "اشترِ زيت الشعر العشبي"],
  ["page.about.shopCta", "en", "Shop Now", "Buy Now"], ["page.about.shopCta", "ar", "تسوّق الآن", "اشترِ الآن"], ["page.guides.shopCta", "en", "Shop Now", "Buy Now"], ["page.guides.shopCta", "ar", "تسوّق الآن", "اشترِ الآن"],
];
function renameShop(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.products-page'").get()) return;
  const fix = db.prepare("update texts set value=? where key=? and lang=? and value=?");
  for (const [k, l, a, b] of RENAMED) fix.run(b, k, l, a);
  // the FAQ on how to order named the shop
  const faq = db.prepare("select id from items where type='faq'").pluck().all() as number[];
  const swap: Record<string, [string, string]> = { en: ["from our Shop or Product Detail page", "from our Products page or the product's own page"], ur: ["ہماری شاپ یا پروڈکٹ کے صفحے سے", "ہمارے پروڈکٹس کے صفحے یا پروڈکٹ کے اپنے صفحے سے"], ar: ["من صفحة المتجر أو صفحة المنتج", "من صفحة المنتجات أو صفحة المنتج نفسه"], es: ["en la Tienda o en la página del producto", "en la página de Productos o en la página del producto"] };
  for (const id of faq) for (const [l, [a, b]] of Object.entries(swap)) db.prepare("update texts set value=replace(value,?,?) where key=? and lang=?").run(a, b, `item.${id}.answer`, l);
  db.prepare("insert into settings values('seeded.products-page','1')").run();
}
// New shop words, in every language the site has.
function addTexts(db: Database, flag: string, keys: RegExp) {
  if (db.prepare("select 1 from settings where key=?").get(flag)) return;
  const langs = new Set((db.prepare("select code from languages").all() as { code: string }[]).map((l) => l.code)); const put = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)");
  for (const [code, t] of Object.entries(SHOP_TEXTS)) if (langs.has(code)) for (const [k, v] of Object.entries(t)) if (keys.test(k)) put.run(`page.ui.${k}`, code, v);
  db.prepare("insert into settings values(?,'1')").run(flag);
}
// Sizes have an amount and a unit (ml, litres, grams...). The words for the units, in every language; sizes made before this are millilitres.
function addUnits(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.units'").get()) return;
  const langs = new Set((db.prepare("select code from languages").all() as { code: string }[]).map((l) => l.code));
  const put = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)");
  for (const [code, t] of Object.entries(SHOP_TEXTS)) if (langs.has(code)) for (const [k, v] of Object.entries(t)) if (k.startsWith("unit")) put.run(`page.ui.${k}`, code, v);
  for (const r of db.prepare("select id,data from items where type='size'").all() as { id: number; data: string }[]) {
    const d = JSON.parse(r.data); if (d.unit) continue; const { ml, ...rest } = d;
    db.prepare("update items set data=? where id=?").run(JSON.stringify({ ...rest, amount: ml ?? (parseInt(db.prepare("select value from texts where key=? and lang='en'").pluck().get(`item.${r.id}.name`) as string) || null), unit: "ml" }), r.id);
    db.prepare("delete from texts where key=?").run(`item.${r.id}.name`); // the name is now made from the amount and unit
  }
  db.prepare("insert into settings values('seeded.units','1')").run();
}
// Sizes become a list in admin (Product sizes) that products choose from: one entry for every size the products have now, written in every language.
function addSizeList(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.sizelist'").get()) return;
  const langs = new Set((db.prepare("select code from languages").all() as { code: string }[]).map((l) => l.code)); langs.add("en");
  const put = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)"); const byMl = new Map<number, number>();
  const sizeText = (id: number) => (db.prepare("select value from texts where key=? and lang='en'").pluck().get(`item.${id}.size`) as string | undefined) ?? "";
  for (const r of db.prepare("select id,data from items where type='product' order by sort,id").all() as { id: number; data: string }[]) {
    const d = JSON.parse(r.data); if (d.sizeId) continue; const ml = parseInt(sizeText(r.id)); if (!ml) continue;
    let sid = byMl.get(ml);
    if (!sid) {
      sid = Number(db.prepare("insert into items(type,sort,data) values('size',(select coalesce(max(sort),-1)+1 from items where type='size'),?)").run(JSON.stringify({ ml })).lastInsertRowid); byMl.set(ml, sid);
      for (const code of ["en", "ur", "ar", "es"] as Lang[]) if (langs.has(code)) put.run(`item.${sid}.name`, code, SIZE[code](ml));
      // any other language keeps this product's own size text
      for (const code of langs) if (!(code in SIZE)) { const v = db.prepare("select value from texts where key=? and lang=?").pluck().get(`item.${r.id}.size`, code) as string | undefined; if (v) put.run(`item.${sid}.name`, code, v); }
    }
    db.prepare("update items set data=? where id=?").run(JSON.stringify({ ...d, sizeId: sid }), r.id);
  }
  // sort the list from small to big
  [...byMl.entries()].sort((a, b) => a[0] - b[0]).forEach(([, id], i) => db.prepare("update items set sort=? where id=?").run(i, id));
  db.prepare("insert into settings values('seeded.sizelist','1')").run();
}
function addProducts(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.catalog'").get()) return;
  const langs = new Set((db.prepare("select code from languages").all() as { code: string }[]).map((l) => l.code)); langs.add("en");
  const put = db.prepare("insert or ignore into texts(key,lang,value) values(?,?,?)");
  for (const [code, t] of Object.entries(SHOP_TEXTS)) if (langs.has(code)) for (const [k, v] of Object.entries(t)) put.run(`page.ui.${k}`, code, v);
  const rows = (db.prepare("select id,data from items where type='product'").all() as { id: number; data: string }[]).map((r) => ({ id: r.id, d: JSON.parse(r.data) }));
  // the products already on the site are hair oils
  for (const r of rows) if (!r.d.group) db.prepare("update items set data=? where id=?").run(JSON.stringify({ ...r.d, group: "oil" }), r.id);
  const media = new Map((db.prepare("select id,key from media where key is not null").all() as { id: number; key: string }[]).map((m) => [m.key, m.id]));
  let sort = (db.prepare("select coalesce(max(sort),-1)+1 n from items where type='product'").get() as { n: number }).n;
  for (const p of PRODUCTS) {
    if (rows.some((r) => r.d.slug === p.slug)) continue;
    const images = p.img.map((k) => media.get(k)).filter((x): x is number => !!x);
    const id = Number(db.prepare("insert into items(type,sort,data) values('product',?,?)").run(sort++, JSON.stringify({ slug: p.slug, group: p.group, price: p.price, featured: false, inStock: true, images, packs: [] })).lastInsertRowid);
    for (const code of ["en", "ur", "ar", "es"] as Lang[]) {
      if (!langs.has(code)) continue;
      const [name, tagline, description, highlights] = p[code];
      const v: Record<string, string> = { name, badge: BADGE[p.group][code], tagline, size: SIZE[code](p.ml), summary: description, description, highlights: highlights.split("|").join("\n") };
      for (const [k, x] of Object.entries(v)) put.run(`item.${id}.${k}`, code, x);
    }
  }
  db.prepare("insert into settings values('seeded.catalog','1')").run();
}
