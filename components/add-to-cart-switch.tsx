import { addToCartOn } from "@/lib/add-to-cart"; import { toggleAddToCart } from "@/app/admin/actions";
// The site-wide "Add to Cart" switch, shown in admin on Overview and on the Products list. back: the page to return to.
export function AddToCartSwitch({ back }: { back: "/admin" | "/admin/items/product" }) {
  const on = addToCartOn();
  return <form action={toggleAddToCart} className="card p-5 mb-6 flex items-center justify-between gap-5"><input type="hidden" name="on" value={on ? "0" : "1"} /><input type="hidden" name="back" value={back} />
    <div className="min-w-0"><h2 id="atc-switch" className="font-headline text-headline-sm">Add to Cart button: {on ? "On" : "Off"}</h2><p id="atc-help" className="text-body-sm text-light-on-surface-variant">{on ? "Customers see Add to Cart and Buy Now on the whole site." : "Add to Cart is hidden on the whole site. Customers order with Buy Now."} The change is live at once.</p></div>
    <button type="submit" role="switch" aria-checked={on} aria-labelledby="atc-switch" aria-describedby="atc-help" className={`relative shrink-0 w-14 h-8 rounded-full border transition-colors ${on ? "bg-light-primary border-light-primary" : "bg-light-surface-container border-light-outline"}`}><span aria-hidden className={`absolute top-1/2 -translate-y-1/2 w-6 h-6 rounded-full transition-all ${on ? "end-1 bg-light-on-primary" : "start-1 bg-light-outline"}`} /></button></form>;
}
