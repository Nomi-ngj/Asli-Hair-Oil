import type { MetadataRoute } from "next"; import { base, seo } from "@/lib/seo";
export const dynamic = "force-dynamic";
export default async function robots(): Promise<MetadataRoute.Robots> {
  const root = await base(); if (!seo().index) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin"] }, sitemap: `${root}/sitemap.xml` };
}
