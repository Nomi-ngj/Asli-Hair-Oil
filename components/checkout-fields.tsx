import { checkoutConfig } from "@/lib/checkout-fields"; import type { FieldKey } from "@/lib/checkout-config"; import { defaultLang, pageText } from "@/lib/content"; import { saveCheckoutFields } from "@/app/admin/checkout-actions";
// Top of the Checkout fields page in admin: the fields the checkout always had. The shop's own fields are the list under it.
const NOTES: Record<FieldKey, string> = {
  whatsapp: "Order messages go to this number. Hidden or left empty: they go to the mobile number.", email: "", area: "",
  address: "Needed by the rider to find the buyer.", postalCode: "",
};
export function CheckoutFields() {
  const c = checkoutConfig(), ui = pageText("ui", defaultLang().code); const label: Record<FieldKey, string> = { whatsapp: ui.waNumber, email: ui.email, area: ui.area, address: ui.street, postalCode: ui.postal };
  const row = "flex flex-wrap items-center justify-between gap-x-5 gap-y-2 py-3";
  return <><form action={saveCheckoutFields} className="card p-5 mb-6 flex flex-col gap-3"><div><h2 className="font-headline text-headline-sm">Standard fields</h2><p className="text-body-sm text-light-on-surface-variant">Choose what customers must fill in, what they can leave empty and what they do not see.</p></div>
    <div className="divide-y divide-light-outline-variant">
      <div className={row}><span>{[ui.fullName, ui.phoneNo, ui.country, ui.city].join(", ")}</span><span className="text-body-sm text-light-on-surface-variant">Always required: every order needs them</span></div>
      {(Object.keys(label) as FieldKey[]).map((k) => <label key={k} className={row}><span className="min-w-0 flex flex-col"><span>{label[k]}</span>{NOTES[k] && <span className="text-body-sm text-light-on-surface-variant">{NOTES[k]}</span>}</span>
        <select name={k} defaultValue={!c[k].show ? "hidden" : c[k].req ? "required" : "optional"} className="field !w-auto py-2"><option value="required">Required</option><option value="optional">Optional</option><option value="hidden">Hidden</option></select></label>)}
      <label className={`${row} cursor-pointer`}><span className="min-w-0 flex flex-col"><span>Tick box: {ui.noHouse}</span><span className="text-body-sm text-light-on-surface-variant">When ticked, the customer fills in “{ui.landmark}” instead of the house number.</span></span><input type="checkbox" name="noHouse" defaultChecked={c.noHouse} className="w-5 h-5 accent-light-primary" /></label>
    </div><button className="btn self-start">Save</button></form>
    <h2 className="font-headline text-headline-sm mb-1">Your own fields</h2><p className="text-body-sm text-light-on-surface-variant mb-3">Press Add to ask customers something more. Their answer is shown on the order. Use Hide to take a field off the checkout.</p></>;
}
