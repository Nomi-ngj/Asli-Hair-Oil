"use client";
import Form from "next/form";
// The shop's filter bar: choosing an option shows the results at once. Price boxes wait for Apply or Enter.
export function ShopFilters({ action, className, label, children }: { action: string; className?: string; label?: string; children: React.ReactNode }) {
  return <Form action={action} scroll={false} aria-label={label} className={className} onChange={(e) => { const el = e.nativeEvent.target as HTMLInputElement | null; if (!el) return; if (el.tagName === "SELECT" || el.type === "checkbox") e.currentTarget.requestSubmit(); }}>{children}</Form>;
}
