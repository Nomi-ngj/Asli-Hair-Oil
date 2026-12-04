"use client";
import Link from "next/link"; import { useSite } from "@/components/cart"; import { Hero } from "@/components/ui";
export default function NF() { const { ui, lang } = useSite(); return <Hero title={ui.notFound}><Link href={`/${lang}`} className="btn-buy">{ui.backHome}</Link></Hero>; }
