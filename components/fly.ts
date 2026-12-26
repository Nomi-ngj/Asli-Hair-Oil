// "Add to Cart" animation: a small copy of the product picture flies from the product to the cart button in the header,
// which then gives a little bump. Decoration only: the product is already in the cart when it starts.
// With "reduce motion" on in the visitor's system settings nothing moves.
const SIZE = 96; // px, the most a flying picture measures

// The product picture that belongs to a button: the largest one in the closest block around it.
function pictureOf(from: Element) {
  for (let el = from.parentElement; el && el.tagName !== "MAIN" && el !== document.body; el = el.parentElement) {
    const big = [...el.querySelectorAll("img")].map((i) => ({ i, r: i.getBoundingClientRect() })).filter((x) => x.r.width >= 80 && x.r.height >= 80).sort((a, b) => b.r.width * b.r.height - a.r.width * a.r.height)[0];
    if (big) return big;
  }
  const i = document.querySelector<HTMLImageElement>("main [data-pic] img"); return i ? { i, r: i.getBoundingClientRect() } : undefined; // the bar at the bottom on phones has no picture near it
}
export function flyToCart(from: Element) {
  const cart = document.querySelector<HTMLElement>("[data-cart]"); if (!cart || !cart.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const pic = pictureOf(from); const top = cart.closest("header")?.getBoundingClientRect().bottom ?? 0;
  // Start on the picture when its middle can be seen, otherwise (scrolled past it, on phones) on the button itself.
  const mid = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  const p = pic && mid(pic.r); const seen = p && p.x > 0 && p.x < innerWidth && p.y > top && p.y < innerHeight;
  const a = seen ? p : mid(from.getBoundingClientRect()); const size = Math.min(SIZE, seen ? pic!.r.width : SIZE);
  const el = document.createElement("div"); el.setAttribute("aria-hidden", "true"); el.setAttribute("popover", "manual"); el.dataset.fly = "";
  el.style.cssText = `position:fixed;inset:auto;left:0;top:0;width:${size}px;height:${size}px;margin:0;padding:0;border:2px solid rgb(var(--c-light-secondary));border-radius:9999px;overflow:hidden;pointer-events:none;z-index:60;background:rgb(var(--c-light-surface));box-shadow:0 12px 30px -8px rgb(0 0 0/.45);will-change:transform`;
  if (pic) { const i = new Image(); i.src = pic.i.currentSrc || pic.i.src; i.alt = ""; i.style.cssText = "width:100%;height:100%;object-fit:cover"; el.append(i); }
  document.body.append(el); el.showPopover?.(); // popover: above everything else on the page
  // A curve that rises first and then drops into the cart, aimed at where the cart button is now.
  const b = mid(cart.getBoundingClientRect()); const c = { x: a.x + (b.x - a.x) * 0.35, y: Math.max(size / 2, Math.min(a.y, b.y) - 40) };
  const frames = Array.from({ length: 25 }, (_, n) => { const t = n / 24, u = 1 - t; const x = u * u * a.x + 2 * u * t * c.x + t * t * b.x, y = u * u * a.y + 2 * u * t * c.y + t * t * b.y;
    const s = t < 0.15 ? 0.5 + (t / 0.15) * 0.5 : 1 - ((t - 0.15) / 0.85) * 0.78; return { transform: `translate(${x - size / 2}px,${y - size / 2}px) scale(${s})`, opacity: t > 0.92 ? 0.4 : 1 }; });
  const fly = el.animate(frames, { duration: 850, easing: "cubic-bezier(.45,.05,.55,.95)", fill: "forwards" });
  const end = () => el.remove(); fly.oncancel = end;
  fly.onfinish = () => { end(); cart.animate([{ transform: "scale(1)" }, { transform: "scale(1.22)" }, { transform: "scale(.94)" }, { transform: "scale(1)" }], { duration: 420, easing: "ease-out" }); };
}
