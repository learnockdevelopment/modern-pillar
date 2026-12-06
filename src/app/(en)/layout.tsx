import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";
import "../globals.css";
import { getDynamicSiteData } from "@/lib/cms";
import { buildCustomFontCss } from "@/lib/fonts";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { content, settings } = await getDynamicSiteData("en");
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

export default async function EnglishLayout({ children }: { children: ReactNode }) {
  const { settings } = await getDynamicSiteData("en");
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
    <html lang="en" dir="ltr" style={themeVars}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..600;1,9..144,300..500&family=Inter+Tight:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap"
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
