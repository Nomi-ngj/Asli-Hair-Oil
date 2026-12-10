"use client";
import { useState } from "react";
// Shipping page: what customers pay in each city, narrowed to one country or searched by name, right away (no reload).
export type FeeRow = { id: number; name: string; country: string; km: number | null; fee: number | null; areas: number };
export function FeeTable({ rows, countries, currency }: { rows: FeeRow[]; countries: { code: string; name: string }[]; currency: string }) {
  const [cc, setCc] = useState(""); const [q, setQ] = useState(""); const needle = q.trim().toLowerCase();
  const shown = rows.filter((c) => (!cc || c.country === cc) && (!needle || c.name.toLowerCase().includes(needle)));
  const nameOf = (code: string) => countries.find((w) => w.code === code)?.name ?? code;
  return <section className="card p-5"><h2 className="font-headline text-headline-sm mb-3">What customers pay ({shown.length === rows.length ? `${rows.length} cities` : `${shown.length} of ${rows.length} cities`})</h2>
    <div className="flex flex-wrap gap-3 items-end mb-4"><label className="lbl">Country<select value={cc} onChange={(e) => setCc(e.target.value)} className="field mt-1"><option value="">All countries</option>{countries.map((w) => <option key={w.code} value={w.code}>{w.name} ({rows.filter((c) => c.country === w.code).length})</option>)}</select></label>
      <label className="lbl">City<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" className="field mt-1" /></label>{(cc || needle) && <button type="button" onClick={() => { setCc(""); setQ(""); }} className="underline pb-3">Show all</button>}</div>
    {!shown.length && <p>No city found.</p>}
    <table className="w-full text-start"><thead><tr><th className="text-start">City</th><th className="text-start">Distance</th><th className="text-start">Fee</th><th className="text-start">Areas</th><th /></tr></thead><tbody>{shown.map((c) => <tr key={c.id} className="border-t border-light-outline-variant"><td className="py-1">{c.name}{!cc && <span className="ms-2 text-body-sm text-light-on-surface-variant">{nameOf(c.country)}</span>}</td><td>{c.km === null ? "-" : `${c.km} km`}</td><td>{c.fee === null ? "To be confirmed" : `${currency} ${c.fee}`}</td><td><a className="underline" href={`/admin/places?city=${c.id}`} aria-label={`Areas of ${c.name}`}>{c.areas}</a></td><td className="text-end"><a className="underline text-body-sm" href={`/admin/places?country=${c.country}`}>Edit</a></td></tr>)}</tbody></table></section>;
}
