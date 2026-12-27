import type { Database } from "better-sqlite3";
// Corrects the "Ad tags" point of the privacy policy. It said phone numbers are never sent to the ad companies, but their tags
// receive the address of each page, and the address of the order tracking page has the customer's phone number in it.
// Runs once, for every language the policy is written in.
const OLD = "We never send them your name, phone number or address.";
export const ADS_TEXT: Record<string, string> = {
  en: "These tags also receive the address of the page you open. The address of your order tracking page contains your order number and phone number, so these companies may receive them when you open it. We do not send them your name or delivery address.",
  ur: "ان ٹیگز کو اس صفحے کا ایڈریس (لنک) بھی ملتا ہے جو آپ کھولتے ہیں۔ آپ کے آرڈر ٹریکنگ صفحے کے لنک میں آپ کا آرڈر نمبر اور فون نمبر ہوتا ہے، اس لیے اسے کھولنے پر یہ ان کمپنیوں کو مل سکتے ہیں۔ ہم انہیں آپ کا نام یا ڈیلیوری کا پتہ نہیں بھیجتے۔",
  ar: "تتلقى هذه العلامات أيضًا عنوان (رابط) الصفحة التي تفتحها. يحتوي رابط صفحة تتبع طلبك على رقم طلبك ورقم هاتفك، لذلك قد تتلقاهما هذه الشركات عند فتحها. لا نرسل إليها اسمك أو عنوان التوصيل.",
  es: "Estas etiquetas también reciben la dirección (URL) de la página que abres. La de la página de seguimiento de tu pedido contiene tu número de pedido y tu teléfono, por lo que estas empresas pueden recibirlos cuando la abres. No les enviamos tu nombre ni tu dirección de entrega.",
  nl: "Deze tags ontvangen ook het webadres van de pagina die je opent. Het webadres van de pagina om je bestelling te volgen bevat je bestelnummer en telefoonnummer, dus deze bedrijven kunnen die ontvangen als je die pagina opent. We sturen ze niet je naam of bezorgadres.",
  fa: "این برچسب‌ها نشانی (لینک) صفحه‌ای را که باز می‌کنید نیز دریافت می‌کنند. لینک صفحه پیگیری سفارش شما شماره سفارش و شماره تلفن شما را در خود دارد، بنابراین ممکن است این شرکت‌ها هنگام باز کردن آن این اطلاعات را دریافت کنند. ما نام یا نشانی تحویل شما را برای آن‌ها نمی‌فرستیم.",
};
const TITLE: Record<string, string> = { en: "Ad tags", ur: "اشتہاری ٹیگز", ar: "علامات الإعلانات", es: "Etiquetas de anuncios", nl: "Advertentietags", fa: "برچسب‌های تبلیغاتی" };
export function fixAds(body: string, lang: string) {
  const text = ADS_TEXT[lang] ?? ADS_TEXT.en; let out = body;
  if (body.includes(OLD)) out = body.replace(OLD, text);
  else {
    const lines = body.split("\n"); const at = lines.findIndex((l) => /^\s*-\s/.test(l) && /tiktok|ٹک ?ٹاک|تيك ?توك|تیک[ \u200c]?تاک/i.test(l));
    if (at >= 0) { const parts = lines[at].trimEnd().split(/(?<=[.۔])\s+/); if (parts.length > 1) parts[parts.length - 1] = text; else parts.push(text); lines[at] = parts.join(" "); } // the "never send" sentence is the last one
    else { const first = lines.findIndex((l) => /^\s*-\s/.test(l)); let end = first < 0 ? lines.length : first; while (first >= 0 && end < lines.length && /^\s*-\s/.test(lines[end])) end++; lines.splice(end, 0, `- **${TITLE[lang] ?? TITLE.en}:** ${text}`); }
    out = lines.join("\n");
  }
  return out.replace(/^Last updated: .*$/m, "Last updated: 27 December 2026");
}
export function upgradePolicyAds(db: Database) {
  if (db.prepare("select 1 from settings where key='seeded.policyads'").get()) return;
  const policy = (db.prepare("select id,data from items where type='policy'").all() as { id: number; data: string }[]).find((p) => { try { return JSON.parse(p.data).slug === "privacy"; } catch { return false; } });
  if (policy) for (const t of db.prepare("select lang,value from texts where key=?").all(`item.${policy.id}.body`) as { lang: string; value: string }[]) {
    if (!t.value.trim() || /^\s*\[/.test(t.value)) continue; // empty or not written yet
    db.prepare("update texts set value=? where key=? and lang=?").run(fixAds(t.value, t.lang), `item.${policy.id}.body`, t.lang);
  }
  db.prepare("insert or replace into settings(key,value) values('seeded.policyads','1')").run();
}
