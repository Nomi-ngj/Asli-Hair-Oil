import { ITEM_TYPES, PAGES } from "@/lib/schema";

// Admin menu, grouped by the site page each item belongs to; adminNav() sorts it A to Z. Anything in PAGES or ITEM_TYPES that is
// not placed below still shows up (under "Pages" or "Lists"), so a new page or list is never hidden.
export type NavItem = { href: string; label: string };
export type NavSection = { title: string; items: NavItem[] };

const page = (k: string, label?: string): NavItem => ({ href: `/admin/pages/${k}`, label: label ?? PAGES[k]?.label ?? k });
const list = (k: string, label?: string): NavItem => ({ href: `/admin/items/${k}`, label: label ?? ITEM_TYPES[k]?.plural ?? k });

const SECTIONS: NavSection[] = [
  { title: "Orders and sales", items: [{ href: "/admin/orders", label: "Orders" }, { href: "/admin/sales", label: "Sales" }, { href: "/admin/stock", label: "Stock" }, { href: "/admin/analytics", label: "Analytics" }, { href: "/admin/activity", label: "Visitor activity" }, page("whatsapp")] },
  { title: "Home", items: [page("home", "Home page text and pictures"), list("point", "Product points"), list("why", "Why us")] },
  { title: "Products", items: [page("shop", "Products page text and pictures"), list("product", "Products"), list("ptype"), list("size"), page("offtag"), page("product", "Product page text (shared)"), list("benefit", "Benefits"), list("step", "How to use"), list("preview", "Ingredient summary"), list("upcoming", "Coming soon products")] },
  { title: "Customer reviews", items: [list("review", "Reviews"), page("reviews", "Reviews section text")] },
  { title: "Ingredients", items: [page("ingredients", "Ingredients page text and pictures"), list("ingredient"), list("category")] },
  { title: "Cart and checkout", items: [page("cart", "Cart and checkout text"), list("cofield"), list("payment"), list("coupon"), { href: "/admin/shipping", label: "Shipping" }, { href: "/admin/places", label: "Countries and places" }] },
  { title: "About", items: [page("about", "About page text and pictures"), list("value", "Brand values")] },
  { title: "Contact", items: [page("contact", "Contact page text and pictures"), list("faq"), { href: "/admin/messages", label: "Messages" }] },
  { title: "Guides", items: [page("guides", "Guides page text and pictures"), list("guide", "Guides")] },
  { title: "Header and footer", items: [page("site", "Header, footer and logo"), list("slider"), list("social"), page("ui")] },
  { title: "Pages", items: [page("track"), list("policy")] },
  { title: "Site-wide", items: [{ href: "/admin/seo", label: "Search engines (SEO)" }, { href: "/admin/media", label: "Pictures" }, { href: "/admin/theme", label: "Colours and fonts" }, { href: "/admin/languages", label: "Languages" }, { href: "/admin/translations", label: "Translations" }] },
  { title: "You", items: [{ href: "/admin/account", label: "Password" }] },
];

export function adminNav(): NavSection[] {
  const placed = new Set(SECTIONS.flatMap((s) => s.items.map((i) => i.href)));
  const extra = (k: string) => !placed.has(k);
  const sections = SECTIONS.map((s) => ({ ...s, items: [...s.items] }));
  const morePages = Object.keys(PAGES).map((k) => page(k)).filter((i) => extra(i.href));
  const moreLists = Object.keys(ITEM_TYPES).map((k) => list(k)).filter((i) => extra(i.href));
  const at = (t: string) => sections.find((s) => s.title === t)!;
  at("Pages").items.push(...morePages);
  if (moreLists.length) sections.push({ title: "Lists", items: moreLists });
  // A to Z by the label shown, sections and the items inside them, so anything added later lands in place.
  // "You" (password; View site and Sign out follow it) always stays last.
  const az = (a: string, b: string) => a.localeCompare(b, "en", { sensitivity: "base", numeric: true });
  for (const x of sections) x.items.sort((a, b) => az(a.label, b.label));
  const last = (x: NavSection) => (x.title === "You" ? 1 : 0);
  return sections.sort((a, b) => last(a) - last(b) || az(a.title, b.title));
}
