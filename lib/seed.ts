import type { Database } from "better-sqlite3";
import urdu from "./urdu.json"; import POLICIES from "./policies.json";
const MEDIA: [string, string, string][] = [
  ["product-bottle", "Product bottle", "Herbal hair oil bottle on stone with white flowers and rosemary"], ["bottle-closeup", "Bottle close-up", "Close view of the hair oil bottle"], ["bhringraj", "Bhringraj", "Dried Bhringraj botanical leaves and herbal oil"], ["oil-texture", "Oil texture", "Golden botanical oil texture"], ["ritual", "Hair-care ritual", "Traditional herbal haircare ritual with amber bottle, wooden comb, and linen towel"], ["amla-stone", "Amla on stone", "Fresh green Amla fruit on travertine stone"], ["rosemary", "Rosemary", "Fresh Rosemary sprigs beside amber vial"], ["methi-seeds", "Methi seeds", "Golden Methi fenugreek seeds in ceramic dish"], ["coconut-oil", "Coconut oil", "Cold-pressed Coconut Oil in amber dish"], ["amla", "Amla", "Amla botanical fruit"], ["mehndi-leaves", "Mehndi leaves", "Mehndi henna leaves"], ["balchhar", "Balchhar", "Balchhar spikenard root"], ["habb-ul-aas", "Habb-ul-aas", "Habb-ul-aas myrtle berries"], ["tukhm-e-kahu", "Tukhm-e-kahu", "Tukhm-e-kahu botanical seeds"], ["khashkhash", "Khashkhash", "Khashkhash poppy seeds"], ["chharila", "Chharila", "Chharila stone flower lichen"], ["tez-pat", "Tez Pat", "Tez Pat bay leaf"], ["sesame-oil", "Sesame oil", "Pure Sesame (Til) Oil"], ["badam-oil", "Badam oil", "Pure Badam Sweet Almond Oil"], ["castor-oil", "Castor oil", "Pure Castor Oil"], ["kalonji-oil", "Kalonji oil", "Pure Kalonji Black Seed Oil"], ["alsi-oil", "Alsi oil", "Pure Alsi Flaxseed Oil"],
];
const ING: [string, string, string, string, string][] = [
  ["h", "Amla", "Fruit", "Traditional South Asian gooseberry fruit valued in hair-care routines for conditioning strands and adding natural luster.", "amla"],
  ["h", "Bhringraj", "Whole Herb", "Classic botanical leaf traditionally steeped in herbal oils to support a nourished scalp and fuller-looking hair.", "bhringraj"],
  ["h", "Methi Seeds", "Seeds", "Golden fenugreek seeds known in traditional care for softening hair texture and easing dryness along the length.", "methi-seeds"],
  ["h", "Mehndi Leaves", "Leaves", "Whole henna leaves infused at low heat for their natural conditioning properties and smooth finish.", "mehndi-leaves"],
  ["h", "Rosemary", "Sprigs", "Aromatic woody herb steeped into the oil base to refresh the scalp and impart crisp botanical clarity.", "rosemary"],
  ["h", "Balchhar", "Root", "Traditional spikenard root prized in South Asian apothecaries for its earthy aroma and hair-conditioning heritage.", "balchhar"],
  ["h", "Habb-ul-aas", "Berries", "Myrtle berries long included in classical herbal oil blends to support rich color tone and soft texture.", "habb-ul-aas"],
  ["h", "Tukhm-e-kahu", "Seeds", "Botanical seeds traditionally macerated into soothing oils to bring calm comfort to dry scalps.", "tukhm-e-kahu"],
  ["h", "Khashkhash", "Seeds", "Fine poppy seeds rich in natural emollient lipids that help leave hair feeling supple and smooth.", "khashkhash"],
  ["h", "Chharila", "Lichen", "Stone flower botanical used in traditional South Asian formulations for its subtle woody depth and conditioning role.", "chharila"],
  ["h", "Tez Pat", "Leaf", "Aromatic bay leaf steeped alongside whole herbs to round out the warm, earthy botanical infusion.", "tez-pat"],
  ["o", "Coconut Oil", "Pure Oil", "Lightweight botanical oil that helps seal moisture along the hair shaft and soften dry ends.", "coconut-oil"],
  ["o", "Sesame (Til) Oil", "Pure Oil", "Traditional golden carrier oil used as a warming base for steeping whole Pakistani herbs.", "sesame-oil"],
  ["o", "Badam Oil", "Pure Oil", "Sweet almond oil valued for its silky feel, helping condition strands and leave hair manageable.", "badam-oil"],
  ["o", "Castor Oil", "Pure Oil", "Rich, viscous botanical oil that coats coarse strands to support the appearance of fuller-looking hair.", "castor-oil"],
  ["o", "Kalonji Oil", "Pure Oil", "Pressed from black Nigella seeds, long cherished in traditional hair-care rituals for scalp nourishment.", "kalonji-oil"],
  ["o", "Alsi Oil", "Pure Oil", "Flaxseed oil containing plant-derived fatty acids that help smooth frizz and boost natural shine.", "alsi-oil"],
  ["e", "Rosemary", "Essential Oil", "Crisp herbaceous distillate that brings refreshing clarity to the scalp massage ritual.", ""],
  ["e", "Peppermint", "Essential Oil", "Cooling botanical note that lends a clean, invigorating sensation during application.", ""],
  ["e", "Rose", "Essential Oil", "Delicate floral essence that softens the herbal profile with a quiet, refined finish.", ""],
  ["e", "Sandalwood", "Essential Oil", "Warm, grounding wood note that anchors the aromatic blend with understated depth.", ""],
  ["v", "Vitamin E", "Oil-Soluble Antioxidant", "Incorporated into the final blend as an oil-soluble nutrient, Vitamin E serves a dual role in ASLI Naturals Herbal Hair Oil: it helps condition dry strands for a softer finish while naturally supporting the freshness and stability of our six cold-pressed botanical oils.", ""],
];
const HOME: Record<string, [string, string, string, string]> = {
  "Amla": ["", "Traditional Herb", "Rich in natural phytonutrients and antioxidants that condition the scalp and reinforce strand vitality.", "amla-stone"],
  "Bhringraj": ["", "Traditional Herb", "Revered in South Asian herbalism for supporting root resilience and encouraging fuller-looking hair.", ""],
  "Rosemary": ["", "Herb & Oil", "Invigorates the scalp with crisp botanical clarity and supports healthy-looking roots.", ""],
  "Methi Seeds": ["Methi", "Seeds", "Traditional fenugreek seeds prized for smoothing dry cuticles and adding natural softness.", ""],
  "Coconut Oil": ["", "Pure Oil", "Penetrates the hair shaft to lock in moisture and carry herbal actives deep to the roots.", ""],
};
const HERBS = "Amla, Bhringraj, Methi Seeds, Mehndi Leaves, Rosemary, Balchhar, Habb-ul-aas, Tukhm-e-kahu, Khashkhash, Chharila, and Tez Pat.";
export function seed(db: Database) {
  const lang = db.prepare("insert into languages(code,name,dir,enabled,is_default,heading,body,sort) values(?,?,?,?,?,?,?,?)");
  lang.run("en", "English", "ltr", 1, 1, null, null, 0);
  lang.run("ur", "اردو", "rtl", 0, 0, "Noto Nastaliq Urdu", "Noto Nastaliq Urdu", 1);
  const text = db.prepare("insert or replace into texts(key,lang,value) values(?,?,?)");
  const ids: Record<string, number> = {};
  for (const [k, label, alt] of MEDIA) {
    const bottle = k === "product-bottle" || k === "bottle-closeup";
    ids[k] = Number(db.prepare("insert into media(key,label,file,default_file,placeholder,note) values(?,?,?,?,?,?)").run(k, label, `${k}.jpg`, `${k}.jpg`, bottle ? 1 : 0,
      bottle ? "Concept picture from the design. Replace it with a real photo of your bottle." : "").lastInsertRowid);
    text.run(`media.${ids[k]}.alt`, "en", alt);
  }
  const item = (type: string, data: object, texts: Record<string, string>) => {
    const sort = (db.prepare("select count(*) n from items where type=?").get(type) as { n: number }).n;
    const id = Number(db.prepare("insert into items(type,sort,data) values(?,?,?)").run(type, sort, JSON.stringify(data)).lastInsertRowid);
    for (const [k, v] of Object.entries(texts)) if (v) text.run(`item.${id}.${k}`, "en", v);
    return id;
  };
  const pairs = (type: string, rows: [string, string][]) => rows.forEach(([title, body]) => item(type, {}, { title, body }));
  item("product", { slug: "herbal-hair-oil", price: null, featured: true, inStock: true, images: ["product-bottle", "bottle-closeup", "bhringraj", "oil-texture", "ritual"].map((k) => ids[k]) }, {
    name: "ASLI Naturals Herbal Hair Oil", badge: "Proudly Made in Pakistan", tagline: "Pure from the roots. Stronger roots, fuller hair.", size: "500ml",
    summary: "Formulated to deeply nourish the scalp barrier, fortify fragile strands from the root bed, and restore natural luster without heavy silicones or synthetic fragrance.",
    description: "A nourishing botanical hair oil crafted with 11 traditional herbs, 6 pure oils, Vitamin E, and 4 essential oils—designed to condition hair and support the appearance of stronger, healthier-looking hair.",
    highlights: "11 traditional herbs\n6 pure oils\nVitamin E\nRosemary, peppermint, rose & sandalwood essential oils" });
  const cats: Record<string, number> = {
    h: item("category", { style: "cards" }, { name: "11 Traditional Herbs", kicker: "Section I", note: "Whole Roots, Seeds & Leaves" }),
    o: item("category", { style: "cards" }, { name: "6 Pure Oils", kicker: "Section II", note: "Cold-Pressed Carrier Matrix" }),
    e: item("category", { style: "text" }, { name: "Essential Oil Blend", kicker: "Section III", note: "Pure Botanical Distillates" }),
    v: item("category", { style: "band" }, { name: "Vitamin E", kicker: "Section IV · Active Finish", note: "Conditioning Support · Oil Blend Preservation · {size} Formulation" }) };
  for (const [c, name, part, description, img] of ING) {
    const h = c === "e" ? undefined : HOME[name];
    item("ingredient", { category: cats[c], image: ids[img] ?? null, home: !!h, homeImage: h?.[3] ? ids[h[3]] : null }, { name, part, description, homeName: h?.[0] ?? "", homeTag: h?.[1] ?? "", homeText: h?.[2] ?? "" });
  }
  pairs("point", [["Scalp Vitality", "Calms dryness & nourishes follicles"], ["Root Strength", "Supports fuller, resilient hair"], ["Pure Infusion", "11 herbs, 6 oils & Vitamin E"]]);
  pairs("why", [["11 Traditional Herbs", HERBS], ["6 Pure Oils", "Coconut Oil, Sesame (Til) Oil, Badam Oil, Castor Oil, Kalonji Oil, and Alsi Oil."], ["Vitamin E", "Antioxidant nourishment to protect hair lipids and support scalp comfort."], ["Essential Oil Blend", "Rosemary, Peppermint, Rose, and Sandalwood essential oils for a calm herbal aroma."], ["Made in Pakistan", "Proudly crafted in Pakistan, bringing ancestral botanical wisdom to modern luxury care."]]);
  pairs("benefit", [["Nourishing Routine", "Designed for a nourishing hair-care routine that honors unhurried, consistent scalp and strand care."], ["Conditions Hair", "Helps condition hair and soften dry, brittle strands with six pure cold-pressed botanical oils."], ["Stronger Appearance", "Supports the appearance of stronger, healthier-looking hair from the roots to the ends."]]);
  ([["drop", "Step I · Dispense", "Shake the bottle. Pour about one teaspoon (5 ml) into your palm, a little more for long or thick hair. For a warm oil massage, stand the closed bottle in a bowl of warm water for a minute. Never microwave it."], ["massage", "Step II · Massage", "Part your hair into sections and apply the oil along each parting with your fingertips. Massage your scalp gently in small circles for 5 to 10 minutes, then smooth what is left along the lengths."], ["rinse", "Step III · Rinse", "Leave it on for at least 1 hour, or overnight for a deeper treatment. Wash out with a mild shampoo. Use 2 to 3 times a week."]]).forEach(([icon, title, body]) => item("step", { icon }, { title, body }));
  pairs("preview", [["11 Traditional Herbs", HERBS.replace(", and ", ", ")], ["6 Pure Oils", "Coconut Oil, Sesame (Til) Oil, Badam Oil, Castor Oil, Kalonji Oil, Alsi Oil."], ["Vitamin E & Essential Oils", "Vitamin E, Rosemary essential oil, Peppermint essential oil, Rose essential oil, Sandalwood essential oil."]]);
  pairs("value", [["Nature", "Grounded in whole herbs, pure botanical oils, and natural aromatic distillates."], ["Simplicity", "One focused flagship formulation rather than cluttered, unnecessary steps."], ["Quality", "Thoughtful ingredient selection with transparent, honest botanical labeling."], ["Care", "Designed for an unhurried hair-care ritual that nurtures roots and strands alike."]]);
  const faq = (question: string, answer: string, contact: boolean, product: boolean) => item("faq", { contact, product }, { question, answer });
  faq("What is ASLI Naturals Herbal Hair Oil?", "ASLI Naturals Herbal Hair Oil is our flagship botanical hair-care formulation proudly made in Pakistan, designed for a nourishing hair-care routine that helps condition hair and support the appearance of stronger, healthier-looking hair.", true, false);
  faq("What ingredients are included?", "It blends 11 traditional herbs (Amla, Bhringraj, Methi Seeds, Mehndi Leaves, Rosemary, Balchhar, Habb-ul-aas, Tukhm-e-kahu, Khashkhash, Chharila, Tez Pat), 6 pure oils (Coconut, Sesame/Til, Badam, Castor, Kalonji, Alsi), Vitamin E, and Rosemary, Peppermint, Rose, and Sandalwood essential oils.", true, false);
  faq("What is the bottle size?", "The flagship Herbal Hair Oil is offered in a {size} size.", true, true);
  faq("Where is ASLI Naturals Herbal Hair Oil made?", "Proudly made in Pakistan using 11 traditional herbs, 6 pure oils, Vitamin E, and 4 essential oils.", false, true);
  faq("What are the shipping timelines and return policy?", "We deliver across Pakistan, usually in 3 to 5 working days. If your parcel arrives damaged or wrong, tell us within 48 hours and we replace it or refund you. Unopened bottles can be returned within 7 days. The full details are in our Refund and Return Policy.", false, true);
  faq("How should I use the hair oil?", "Apply about one teaspoon along the partings of your hair, massage your scalp gently for 5 to 10 minutes, and leave it on for at least an hour or overnight. Then wash with a mild shampoo. Use it 2 to 3 times a week.", true, false);
  faq("Is it suitable for all hair types?", "It can be used on all hair types. Use a little less on fine or oily hair so it washes out easily. If you have a sensitive scalp, allergies or a skin condition, do a patch test behind your ear first and ask your doctor if you are unsure.", true, false);
  faq("How can I place an order?", "Select ASLI Naturals Herbal Hair Oil ({size}) from our Products page or the product's own page, add it to your cart, and complete your Pakistani delivery details at Checkout.", true, false);
  faq("What payment methods are supported?", "You can pay cash on delivery, card on delivery or by bank transfer. With cash on delivery you pay the rider when your parcel arrives, so you pay nothing online.", true, false);
  faq("How long does delivery take?", "Most orders arrive in 3 to 5 working days anywhere in Pakistan, sometimes sooner in big cities. Once your parcel is sent, you can follow it on our Track your order page with your order number and phone number.", true, false);
  item("payment", {}, { name: "Cash on delivery" });
  for (const name of ["Instagram", "Facebook", "WhatsApp"]) item("social", { url: "" }, { name });
  for (const [slug, title] of [["privacy", "Privacy Policy"], ["terms", "Terms & Conditions"], ["refunds", "Refund and Return Policy"]]) item("policy", { slug }, { title, body: (POLICIES as Record<string, string>)[slug] });
  for (const [k, v] of Object.entries(urdu as Record<string, string>)) text.run(k, "ur", v);
}
