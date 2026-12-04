"use client";
import { useState } from "react"; import { sendMessage } from "@/app/[lang]/actions"; import { useSite } from "./cart";
export function ContactForm() {
  const { ui } = useSite(); const [msg, setMsg] = useState(""); const [bad, setBad] = useState(false); const [busy, setBusy] = useState(false);
  const f = (id: string, label: string, hint: string, type = "text", req = true) => <div className="flex flex-col gap-gutter-xs"><label htmlFor={id} className="lbl">{label}</label><input id={id} name={id} type={type} required={req} maxLength={200} placeholder={hint} className="field" /></div>;
  return <form className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md" onSubmit={async (e) => { e.preventDefault(); const form = e.currentTarget; setBusy(true); try { const r = await sendMessage(Object.fromEntries(new FormData(form)) as Record<string, string>); setBad(!r.ok); setMsg(r.ok ? ui.sent : r.error === "many" ? ui.tooMany : ui.formError); if (r.ok) form.reset(); } catch { setBad(true); setMsg(ui.formError); } setBusy(false); }}>
    {f("name", ui.name, ui.nameHint)}{f("email", ui.email, "you@example.com", "email")}{f("phone", ui.phone, "+92 3XX XXXXXXX", "tel", false)}{f("subject", ui.subject, ui.subjectHint)}
    <div className="sm:col-span-2 flex flex-col gap-gutter-xs"><label htmlFor="message" className="lbl">{ui.message}</label><textarea id="message" name="message" rows={5} required maxLength={4000} placeholder={ui.messageHint} className="field" /></div>
    <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center gap-gutter-md"><button disabled={busy} className="btn px-gutter-xl">{ui.send}</button><span role="status" className={`font-body text-body-sm ${bad ? "text-light-error" : "text-light-tertiary"}`}>{msg}</span></div>
  </form>;
}
