// Phone numbers for orders and WhatsApp. Pakistani mobile numbers, written any common way (0300 1234567,
// 300-1234567, +92 300 1234567, 0092...), become +923001234567. A number from another country must start
// with + or 00 (like +971 50 1234567) and is kept as it is. Anything else cannot get WhatsApp messages.
export function phoneNumber(s: string): string | null {
  const raw = s.trim(), d = raw.replace(/\D/g, "");
  const pk = d.replace(/^0092/, "92").replace(/^92(?=3\d{9}$)/, "").replace(/^0(?=3\d{9}$)/, "");
  if (/^3\d{9}$/.test(pk)) return `+92${pk}`;
  if (/^(\+|00)/.test(raw)) { const intl = d.replace(/^00/, ""); if (/^[1-9]\d{7,14}$/.test(intl) && !intl.startsWith("92")) return `+${intl}`; }
  return null;
}
export const pretty = (p: string) => p.replace(/^\+92(\d{3})(\d{7})$/, "+92 $1 $2");
// A number typed next to a chosen country code (dial: "92", "971", ...). A number that starts with + or 00 already has
// its own country code and is used as it is. Otherwise a leading 0 (the trunk prefix in most countries) is dropped.
// Pakistan keeps the checks above, so it must be a mobile number.
export function phoneWith(dial: string | null, s: string): string | null {
  const raw = s.trim(); if (!dial || dial === "92" || /^(\+|00)/.test(raw)) return phoneNumber(raw);
  const full = dial + raw.replace(/\D/g, "").replace(/^0+/, ""); return /^[1-9]\d{7,14}$/.test(full) ? `+${full}` : null;
}
// "+971501234567" with its code "971" becomes "+971 501234567". Pakistani numbers as above.
export const prettyWith = (p: string, dial: string | null) => (p.startsWith("+92") ? pretty(p) : dial && p.startsWith(`+${dial}`) ? `+${dial} ${p.slice(dial.length + 1)}` : p);
