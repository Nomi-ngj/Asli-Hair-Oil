"use server";
import { redirect } from "next/navigation"; import { revalidatePath } from "next/cache";
import { db } from "@/lib/db"; import { requireAdmin } from "@/lib/auth"; import { FIELD_KEYS } from "@/lib/checkout-config";
// Built-in checkout fields: shown or hidden, required or optional.
export async function saveCheckoutFields(f: FormData) {
  await requireAdmin(); const v: Record<string, unknown> = { noHouse: f.get("noHouse") === "on" };
  for (const k of FIELD_KEYS) { const s = String(f.get(k)); v[k] = { show: s !== "hidden", req: s === "required" }; }
  db().prepare("insert or replace into settings(key,value) values('checkout.fields',?)").run(JSON.stringify(v));
  revalidatePath("/", "layout"); redirect("/admin/items/cofield?ok=Saved");
}
