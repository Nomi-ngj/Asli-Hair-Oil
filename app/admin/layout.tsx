import "../globals.css"; import { themeCss } from "@/lib/theme"; import { fontClass } from "@/lib/fonts";
export const dynamic = "force-dynamic"; export const metadata = { title: "Admin — ASLI Naturals", robots: { index: false, follow: false } };
export default function L({ children }: { children: React.ReactNode }) { return <html lang="en" className={fontClass}><head><style dangerouslySetInnerHTML={{ __html: themeCss() }} /></head><body className="bg-light-surface text-light-on-surface font-body text-body-md antialiased min-h-screen">{children}</body></html>; }
