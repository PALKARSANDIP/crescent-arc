import type { Metadata, Viewport } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { site } from "@/config/site";
import { SmoothScroll } from "@/lib/motion/SmoothScroll";
import { MarblePainter } from "@/components/shared/MarblePainter";
import { Header, type HeaderCopy } from "@/components/shared/Header";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    metadataBase: new URL(site.url),
    title: t("title"),
    description: t("description"),
    openGraph: { title: t("title"), description: t("description"), type: "website", images: ["/media/villa-front-1600.webp"] },
    robots: site.concept ? { index: false, follow: false } : undefined,
  };
}

export const viewport: Viewport = {
  themeColor: "#11261d",
  colorScheme: "light",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const nav = await getTranslations("nav");
  const header = Object.fromEntries(
    (["skip", "home", "label", "villa", "work", "process", "begin"] as const).map((k) => [k, nav(k)]),
  ) as HeaderCopy;
  return (
    <html lang={locale}>
      <body>
        <SmoothScroll />
        <MarblePainter />
        <Header copy={header} />
        {children}
      </body>
    </html>
  );
}
