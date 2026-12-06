import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { ALLOWED_SECTION_KEYS, getSectionsByLocale, updateSection } from "@/lib/cms";
import { normalizeHeroAnimation, SITE_CONTENT } from "@/content/siteContent";
import { verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function PUT(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      locale?: string;
      sectionKey?: string;
      data?: Record<string, unknown>;
      syncHeroAnimation?: boolean;
    };

    const locale = body.locale === "ar" ? "ar" : body.locale === "en" ? "en" : null;
    const sectionKey = String(body.sectionKey || "");

    if (!locale || !ALLOWED_SECTION_KEYS.has(sectionKey)) {
      return NextResponse.json({ error: "Invalid locale or section key" }, { status: 400 });
    }
    if (!body.data || typeof body.data !== "object") {
      return NextResponse.json({ error: "Section data must be an object" }, { status: 400 });
    }

    let payload = body.data;
    if (sectionKey === "hero") {
      const normalizedAnim = normalizeHeroAnimation(
        payload.animation as Parameters<typeof normalizeHeroAnimation>[0]
      );
      payload = { ...payload, animation: normalizedAnim };

      if (body.syncHeroAnimation) {
        const otherLocale = locale === "en" ? "ar" : "en";
        const otherSections = await getSectionsByLocale(otherLocale);
        const otherHero =
          (otherSections.hero as Record<string, unknown> | undefined) ||
          (SITE_CONTENT[otherLocale].hero as unknown as Record<string, unknown>);
        await updateSection(otherLocale, "hero", {
          ...otherHero,
          animation: normalizedAnim,
        });
      }
    }

    await updateSection(locale, sectionKey, payload);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PUT /api/admin/sections error:", err);
    return NextResponse.json({ error: "Failed to save section" }, { status: 500 });
  }
}
