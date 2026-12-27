// The short code of a visitor, like V-7K4QM. It is worked out from the random id kept in their browser, so the cart page,
// their orders and the Visitor activity page in admin all show the same code. It says nothing about who they are.
// Letters and digits that look alike (I, L, O, 0, 1) are left out, so it is easy to read out or type.
const ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const isVid = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9]{8,40}$/i.test(v);
export function codeOf(vid: string) {
  let h = 0x811c9dc5; for (let i = 0; i < vid.length; i++) h = Math.imul(h ^ vid.charCodeAt(i), 0x01000193) >>> 0;
  let out = ""; for (let i = 0; i < 5; i++) { out += ABC[h % ABC.length]; h = Math.floor(h / ABC.length); } return `V-${out}`;
}
// What someone typed in the search box, as a code: "v 7k4qm", "7K4QM" and "V-7K4QM" are the same. null: not a visitor code.
export function readCode(s: string) { const m = s.toUpperCase().replace(/[\s-]/g, "").match(/^V?([A-Z0-9]{5})$/); return m ? `V-${m[1]}` : null; }
