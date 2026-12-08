// Items that can be "pinned" to the home page from their admin list: a badge, a quick on/off button, a filter,
// and they are listed first. The field is the yes/no field on the item that the site reads.
export type Pin = { field: string; badge: string; on: string; off: string; okOn: string; okOff: string; none: string; note: (n: number) => string };
export const PINS: Record<string, Pin> = {
  product: { field: "featured", badge: "Featured", on: "Feature", off: "Unfeature", okOn: "Featured on the home page", okOff: "No longer featured on the home page", none: 'No featured products yet. Press "Feature" on a product to show it on the home page.',
    note: (n) => n === 0 ? "No product is featured, so the home page shows the first product." : n === 1 ? "1 featured: the home page shows it in the big product section." : `${n} featured: the home page shows them in a slider, in this order.` },
  ingredient: { field: "home", badge: "On home page", on: "Show on home", off: "Remove from home", okOn: "Shown on the home page", okOff: "Removed from the home page", none: 'No ingredients are on the home page yet. Press "Show on home" on an ingredient to add it.',
    note: (n) => n === 0 ? "None is on the home page, so the home page has no ingredients section." : `${n} on the home page, in this order: the first 2 are shown big, the rest smaller.` },
  guide: { field: "home", badge: "On home page", on: "Show on home", off: "Remove from home", okOn: "Shown on the home page", okOff: "Removed from the home page", none: 'No guides are chosen for the home page, so it shows the 3 newest. Press "Show on home" on a guide to choose it.',
    note: (n) => n === 0 ? "None chosen, so the home page shows the 3 newest guides by date." : `${n} on the home page, in this order${n > 3 ? " (3 per row)" : ""}.` },
};
