import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";
import "../globals.css";
import { getDynamicSiteData } from "@/lib/cms";
import { buildCustomFontCss } from "@/lib/fonts";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { content, settings } = await getDynamicSiteData("ar");
  return {
    title: content.meta.title,
    description: content.meta.description,
    icons: {
      icon: settings.logoMarkUrl,
    },
    openGraph: {
      title: content.meta.ogTitle,
      description: content.meta.ogDescription,
      images: [content.work.projects[0]?.afterSrc || "/media/rooms/living-after.webp"],
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#f3f2ee",
  viewportFit: "cover",
};

export default async function ArabicLayout({ children }: { children: ReactNode }) {
  const { settings } = await getDynamicSiteData("ar");
  const t = settings.theme;
  const customFontCss = buildCustomFontCss(settings.fonts);
  const themeVars = {
    "--bg": t.bg,
    "--bg-2": t.bg2,
    "--paper": t.paper,
    "--ink": t.ink,
    "--ink-2": t.ink2,
    "--ink-3": t.ink3,
    "--gold": t.gold,
    "--gold-deep": t.goldDeep,
    "--gold-bright": t.goldBright,
    "--gold-ink": t.goldInk,
    "--clay": t.goldDeep,
    "--brass": t.gold,
    "--night": t.night,
    "--cream": t.cream,
    "--logo-mark-size": `${settings.logoMarkSize}px`,
  } as CSSProperties;

  return (
    <html lang="ar" dir="rtl" style={themeVars}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,300..500&display=swap"
          rel="stylesheet"
        />
        {customFontCss && (
          <style id="mp-custom-fonts" dangerouslySetInnerHTML={{ __html: customFontCss }} />
        )}
      </head>
      <body>{children}</body>
    </html>
  );
}
