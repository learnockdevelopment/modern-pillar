import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { getSiteSettings, updateSiteSettings, type SiteSettingsRecord } from "@/lib/cms";
import { DEFAULT_CONTACT_DETAILS, DEFAULT_FONTS, DEFAULT_THEME } from "@/lib/schema";
import { isSafeAssetUrl, sanitizeHex, verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

function sanitizeOptionalAssetUrl(incoming: unknown, fallback: string): string {
  if (typeof incoming !== "string") return fallback;
  const trimmed = incoming.trim();
  if (trimmed === "") return "";
  return isSafeAssetUrl(trimmed) ? trimmed.slice(0, 512) : fallback;
}

export async function PUT(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<SiteSettingsRecord>;
    const current = await getSiteSettings();

    const logoUrl = body.logoUrl && isSafeAssetUrl(body.logoUrl) ? body.logoUrl : current.logoUrl;
    const logoMarkUrl =
      body.logoMarkUrl && isSafeAssetUrl(body.logoMarkUrl) ? body.logoMarkUrl : current.logoMarkUrl;
    const rawLogoSize = Number(body.logoMarkSize);
    const logoMarkSize = Number.isFinite(rawLogoSize)
      ? Math.max(16, Math.min(192, Math.round(rawLogoSize)))
      : current.logoMarkSize;
    const studioImageUrl =
      body.studioImageUrl && isSafeAssetUrl(body.studioImageUrl)
        ? body.studioImageUrl
        : current.studioImageUrl;
    const materialsImageUrl =
      body.materialsImageUrl && isSafeAssetUrl(body.materialsImageUrl)
        ? body.materialsImageUrl
        : current.materialsImageUrl;

    const rawTheme = body.theme || current.theme;
    const theme = {
      bg: sanitizeHex(rawTheme.bg, DEFAULT_THEME.bg),
      bg2: sanitizeHex(rawTheme.bg2, DEFAULT_THEME.bg2),
      paper: sanitizeHex(rawTheme.paper, DEFAULT_THEME.paper),
      ink: sanitizeHex(rawTheme.ink, DEFAULT_THEME.ink),
      ink2: sanitizeHex(rawTheme.ink2, DEFAULT_THEME.ink2),
      ink3: sanitizeHex(rawTheme.ink3, DEFAULT_THEME.ink3),
      gold: sanitizeHex(rawTheme.gold, DEFAULT_THEME.gold),
      goldDeep: sanitizeHex(rawTheme.goldDeep, DEFAULT_THEME.goldDeep),
      goldBright: sanitizeHex(rawTheme.goldBright, DEFAULT_THEME.goldBright),
      goldInk: sanitizeHex(rawTheme.goldInk, DEFAULT_THEME.goldInk),
      night: sanitizeHex(rawTheme.night, DEFAULT_THEME.night),
      cream: sanitizeHex(rawTheme.cream, DEFAULT_THEME.cream),
    };

    const rawContact = { ...DEFAULT_CONTACT_DETAILS, ...current.contact, ...(body.contact || {}) };
    const rawFonts = { ...DEFAULT_FONTS, ...current.fonts, ...(body.fonts || {}) };
    const nextSettings: SiteSettingsRecord = {
      brandName: String(body.brandName || current.brandName).trim().slice(0, 120),
      logoUrl,
      logoMarkUrl,
      logoMarkSize,
      studioImageUrl,
      materialsImageUrl,
      theme,
      contact: {
        phone: String(rawContact.phone || "").slice(0, 120),
        email: String(rawContact.email || "").slice(0, 200),
        addressEn: String(rawContact.addressEn || "").slice(0, 300),
        addressAr: String(rawContact.addressAr || "").slice(0, 300),
        whatsapp: String(rawContact.whatsapp || "").slice(0, 300),
        facebook: String(rawContact.facebook || "").slice(0, 300),
        instagram: String(rawContact.instagram || "").slice(0, 300),
        linkedin: String(rawContact.linkedin || "").slice(0, 300),
        notifyEmail: String(rawContact.notifyEmail || "").slice(0, 200),
      },
      fonts: {
        brandFontUrl: sanitizeOptionalAssetUrl(body.fonts?.brandFontUrl, rawFonts.brandFontUrl),
        titleFontUrl: sanitizeOptionalAssetUrl(body.fonts?.titleFontUrl, rawFonts.titleFontUrl),
        subtitleFontUrl: sanitizeOptionalAssetUrl(body.fonts?.subtitleFontUrl, rawFonts.subtitleFontUrl),
        descriptionFontUrl: sanitizeOptionalAssetUrl(
          body.fonts?.descriptionFontUrl,
          rawFonts.descriptionFontUrl
        ),
        bodyFontUrl: sanitizeOptionalAssetUrl(body.fonts?.bodyFontUrl, rawFonts.bodyFontUrl),
      },
    };

    await updateSiteSettings(nextSettings);
    return NextResponse.json({ ok: true, settings: nextSettings });
  } catch (err) {
    console.error("PUT /api/admin/settings error:", err);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
