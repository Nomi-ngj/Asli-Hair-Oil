import { ITEM_TYPES, PAGES } from "@/lib/schema";

// Admin menu, grouped by the site page each item belongs to. Anything in PAGES or ITEM_TYPES that is
// not placed below still shows up (under "Pages" or "Lists"), so a new page or list is never hidden.
export type NavItem = { href: string; label: string };
export type NavSection = { title: string; items: NavItem[] };

const page = (k: string, label?: string): NavItem => ({ href: `/admin/pages/${k}`, label: label ?? PAGES[k]?.label ?? k });
const list = (k: string, label?: string): NavItem => ({ href: `/admin/items/${k}`, label: label ?? ITEM_TYPES[k]?.plural ?? k });

const SECTIONS: NavSection[] = [
  { title: "Orders and sales", items: [{ href: "/admin/orders", label: "Orders" }, { href: "/admin/stock", label: "Stock" }, { href: "/admin/analytics", label: "Analytics" }, page("whatsapp")] },
  { title: "Home", items: [page("home", "Home page text"), list("point", "Product points"), list("why", "Why us")] },
  { title: "Products", items: [page("shop", "Products page text"), list("product", "Products"), list("size"), page("product", "Product page text (shared)"), list("benefit", "Benefits"), list("step", "How to use"), list("preview", "Ingredient summary"), list("upcoming", "Coming soon")] },
  { title: "Customer reviews", items: [list("review", "Reviews"), page("reviews", "Reviews section text")] },
  { title: "Ingredients", items: [page("ingredients", "Ingredients page text"), list("ingredient"), list("category")] },
  { title: "Cart and checkout", items: [page("cart", "Cart and checkout text"), list("payment"), list("coupon"), { href: "/admin/shipping", label: "Shipping" }, { href: "/admin/places", label: "Countries and places" }] },
  { title: "About", items: [page("about", "About page text"), list("value", "Brand values")] },
  { title: "Contact", items: [page("contact", "Contact page text"), list("faq"), { href: "/admin/messages", label: "Messages" }] },
  { title: "Guides", items: [page("guides", "Guides page text"), list("guide", "Guides")] },
  { title: "Header and footer", items: [page("site"), list("social"), page("ui")] },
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
  if (moreLists.length) sections.splice(sections.length - 2, 0, { title: "Lists", items: moreLists });
  return sections;
}
