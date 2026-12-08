"use client";
import Link from "next/link"; import { useSite } from "@/components/cart"; import { Hero } from "@/components/ui";
// <title> here replaces the home page title, so the tab and search engines see "Page not found".
export default function NF() { const { ui, lang } = useSite(); return <><title>{`${ui.notFound.replace(/[.。۔]\s*$/, "")} | ASLI Naturals`}</title><Hero title={ui.notFound} text={ui.nfText}><div className="flex flex-wrap justify-center gap-gutter-md"><Link href={`/${lang}/product`} className="btn-buy">{ui.shop}</Link><Link href={`/${lang}/contact`} className="btn-line">{ui.contactUs}</Link><Link href={`/${lang}`} className="btn-line">{ui.backHome}</Link></div></Hero></>; }
