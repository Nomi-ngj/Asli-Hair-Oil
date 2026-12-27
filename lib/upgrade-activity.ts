import type { Database } from "better-sqlite3";
// The visitor activity log (table and the visitor code on orders), its two texts on the cart page, and what the privacy
// policy says about the log and about Microsoft Clarity, in every language the site already has (English page texts come
// from lib/schema.ts). Runs once; page texts are never replaced if they already have a value.
export const ACTIVITY_TEXTS: Record<string, Record<string, string>> = {
  ur: { "page.ui.visitorCode": "وزیٹر کوڈ: {code}", "page.ui.visitorHelp": "کوئی مسئلہ ہو تو ہمیں یہ کوڈ بھیجیں، تاکہ ہم آپ کی مدد کر سکیں۔" },
  ar: { "page.ui.visitorCode": "رمز الزائر: {code}", "page.ui.visitorHelp": "إذا واجهت مشكلة، أرسل لنا هذا الرمز لنتمكن من مساعدتك." },
  es: { "page.ui.visitorCode": "Código de visitante: {code}", "page.ui.visitorHelp": "Si algo falla, envíanos este código para que podamos ayudarte." },
  nl: { "page.ui.visitorCode": "Bezoekerscode: {code}", "page.ui.visitorHelp": "Gaat er iets mis? Stuur ons deze code, dan kunnen we je helpen." },
  fa: { "page.ui.visitorCode": "کد بازدیدکننده: {code}", "page.ui.visitorHelp": "اگر مشکلی پیش آمد، این کد را برای ما بفرستید تا بتوانیم کمکتان کنیم." },
};
const POLICY: Record<string, [string, string]> = {
  en: ["- **Activity log:** to find and fix problems, our site keeps a list of the pages opened, the buttons tapped, cart and checkout steps and errors for up to 60 days, under a random visitor code. It does not record what you type. If you place an order, the code is saved with it, so we can help you if something goes wrong.",
    "- **Visit recordings:** we may use Microsoft Clarity to see how visitors use our site, through recordings and heatmaps of taps, scrolling and pages opened. Clarity may use cookies and receives technical data such as your browser, device and IP address. What you type is hidden, and the order review and order tracking screens are hidden or not recorded. Microsoft handles this data under its own privacy statement: https://privacy.microsoft.com/privacystatement"],
  ur: ["- **سرگرمی کا ریکارڈ:** مسائل تلاش کر کے ٹھیک کرنے کے لیے ہماری سائٹ کھولے گئے صفحات، دبائے گئے بٹن، ٹوکری اور چیک آؤٹ کے مراحل اور خرابیوں کی فہرست ایک بے ترتیب وزیٹر کوڈ کے ساتھ زیادہ سے زیادہ 60 دن تک رکھتی ہے۔ آپ جو ٹائپ کرتے ہیں وہ ریکارڈ نہیں ہوتا۔ اگر آپ آرڈر کریں تو یہ کوڈ آرڈر کے ساتھ محفوظ ہوتا ہے، تاکہ مسئلہ ہونے پر ہم آپ کی مدد کر سکیں۔",
    "- **وزٹ کی ریکارڈنگ:** ہم یہ دیکھنے کے لیے Microsoft Clarity استعمال کر سکتے ہیں کہ وزیٹرز ہماری سائٹ کیسے استعمال کرتے ہیں، یعنی ٹیپ، اسکرول اور کھولے گئے صفحات کی ریکارڈنگ اور ہیٹ میپ۔ Clarity کوکیز استعمال کر سکتا ہے اور اسے تکنیکی معلومات ملتی ہیں، جیسے آپ کا براؤزر، ڈیوائس اور آئی پی ایڈریس۔ آپ جو ٹائپ کرتے ہیں وہ چھپا رہتا ہے، اور آرڈر کے جائزے اور آرڈر ٹریکنگ کی اسکرینیں چھپی رہتی ہیں یا ریکارڈ نہیں ہوتیں۔ مائیکروسافٹ اس ڈیٹا کو اپنے پرائیویسی بیان کے مطابق سنبھالتا ہے: https://privacy.microsoft.com/privacystatement"],
  ar: ["- **سجل النشاط:** للعثور على المشكلات وإصلاحها، يحتفظ موقعنا بقائمة بالصفحات المفتوحة والأزرار المضغوطة وخطوات السلة والدفع والأخطاء لمدة تصل إلى 60 يومًا، تحت رمز زائر عشوائي. لا يسجل ما تكتبه. وإذا قدمت طلبًا، يُحفظ الرمز معه حتى نتمكن من مساعدتك إذا حدث خطأ ما.",
    "- **تسجيلات الزيارات:** قد نستخدم Microsoft Clarity لمعرفة كيفية استخدام الزوار لموقعنا، من خلال تسجيلات وخرائط حرارية للنقرات والتمرير والصفحات المفتوحة. قد يستخدم Clarity ملفات تعريف الارتباط ويتلقى بيانات تقنية مثل المتصفح والجهاز وعنوان IP. ما تكتبه يكون مخفيًا، وشاشات مراجعة الطلب وتتبعه مخفية أو غير مسجلة. تتعامل Microsoft مع هذه البيانات وفق بيان الخصوصية الخاص بها: https://privacy.microsoft.com/privacystatement"],
  es: ["- **Registro de actividad:** para encontrar y corregir problemas, nuestro sitio guarda una lista de las páginas abiertas, los botones pulsados, los pasos del carrito y del pago y los errores durante un máximo de 60 días, con un código de visitante aleatorio. No registra lo que escribes. Si haces un pedido, el código se guarda con él para poder ayudarte si algo falla.",
    "- **Grabaciones de visitas:** podemos usar Microsoft Clarity para ver cómo se usa nuestro sitio, mediante grabaciones y mapas de calor de los toques, el desplazamiento y las páginas abiertas. Clarity puede usar cookies y recibe datos técnicos como tu navegador, tu dispositivo y tu dirección IP. Lo que escribes queda oculto, y las pantallas de revisión y seguimiento del pedido están ocultas o no se graban. Microsoft trata estos datos según su propia declaración de privacidad: https://privacy.microsoft.com/privacystatement"],
  nl: ["- **Activiteitenlogboek:** om problemen te vinden en op te lossen, bewaart onze site maximaal 60 dagen een lijst van geopende pagina's, aangetikte knoppen, stappen in de winkelwagen en bij het afrekenen, en fouten, onder een willekeurige bezoekerscode. Wat je typt wordt niet vastgelegd. Als je bestelt, wordt de code bij je bestelling bewaard, zodat we je kunnen helpen als er iets misgaat.",
    "- **Opnames van bezoeken:** we kunnen Microsoft Clarity gebruiken om te zien hoe bezoekers onze site gebruiken, met opnames en heatmaps van tikken, scrollen en geopende pagina's. Clarity kan cookies gebruiken en ontvangt technische gegevens zoals je browser, apparaat en IP-adres. Wat je typt is verborgen, en de schermen om je bestelling te controleren en te volgen zijn verborgen of worden niet opgenomen. Microsoft verwerkt deze gegevens volgens zijn eigen privacyverklaring: https://privacy.microsoft.com/privacystatement"],
  fa: ["- **گزارش فعالیت:** برای یافتن و رفع مشکلات، سایت ما فهرستی از صفحه‌های بازشده، دکمه‌های لمس‌شده، مراحل سبد خرید و پرداخت و خطاها را حداکثر ۶۰ روز با یک کد بازدیدکننده تصادفی نگه می‌دارد. آنچه تایپ می‌کنید ثبت نمی‌شود. اگر سفارش دهید، این کد همراه سفارش ذخیره می‌شود تا در صورت بروز مشکل بتوانیم کمکتان کنیم.",
    "- **ضبط بازدیدها:** ممکن است از Microsoft Clarity استفاده کنیم تا ببینیم بازدیدکنندگان چگونه از سایت استفاده می‌کنند، از طریق ضبط و نقشه حرارتی لمس‌ها، پیمایش و صفحه‌های بازشده. Clarity ممکن است از کوکی استفاده کند و داده‌های فنی مانند مرورگر، دستگاه و نشانی IP شما را دریافت می‌کند. آنچه تایپ می‌کنید پنهان است و صفحه‌های بازبینی و پیگیری سفارش پنهان هستند یا ضبط نمی‌شوند. مایکروسافت این داده‌ها را طبق بیانیه حریم خصوصی خود پردازش می‌کند: https://privacy.microsoft.com/privacystatement"],
};
// The new points go at the end of the first list ("What we collect").
export function addToPolicy(body: string, points: string[]) {
  const lines = body.split("\n"); const first = lines.findIndex((l) => /^\s*-\s/.test(l)); if (first < 0) return `${body.trimEnd()}\n\n${points.join("\n")}`;
  let end = first; while (end < lines.length && /^\s*-\s/.test(lines[end])) end++;
  lines.splice(end, 0, ...points); return lines.join("\n").replace(/^Last updated: .*$/m, "Last updated: 27 December 2026");
}
export function upgradeActivity(db: Database) {
  db.exec(`create table if not exists steps(id integer primary key autoincrement, at text not null, code text not null, type text not null, path text not null default '', device text not null default '', lang text not null default '', admin integer not null default 0, data text not null default '{}');
  create index if not exists steps_code on steps(code, at); create index if not exists steps_at on steps(at);`);
  if (!(db.prepare("pragma table_info(orders)").all() as { name: string }[]).some((c) => c.name === "visitor")) db.exec("alter table orders add column visitor text not null default ''");
  if (db.prepare("select 1 from settings where key='seeded.activity'").get()) return;
  const put = db.prepare("insert into texts(key,lang,value) values(?,?,?) on conflict(key,lang) do update set value=excluded.value where texts.value=''");
  for (const { code } of db.prepare("select code from languages").all() as { code: string }[]) for (const [k, v] of Object.entries(ACTIVITY_TEXTS[code] ?? {})) put.run(k, code, v);
  const policy = (db.prepare("select id,data from items where type='policy'").all() as { id: number; data: string }[]).find((p) => { try { return JSON.parse(p.data).slug === "privacy"; } catch { return false; } });
  if (policy) for (const t of db.prepare("select lang,value from texts where key=?").all(`item.${policy.id}.body`) as { lang: string; value: string }[]) {
    if (!t.value.trim() || /^\s*\[/.test(t.value)) continue; // empty or not written yet
    db.prepare("update texts set value=? where key=? and lang=?").run(addToPolicy(t.value, POLICY[t.lang] ?? POLICY.en), `item.${policy.id}.body`, t.lang);
  }
  db.prepare("insert or replace into settings(key,value) values('seeded.activity','1')").run();
}
