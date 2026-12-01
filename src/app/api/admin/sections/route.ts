import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { ALLOWED_SECTION_KEYS, updateSection } from "@/lib/cms";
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
      data?: unknown;
    };

    const locale = body.locale === "ar" ? "ar" : body.locale === "en" ? "en" : null;
    const sectionKey = String(body.sectionKey || "");

    if (!locale || !ALLOWED_SECTION_KEYS.has(sectionKey)) {
      return NextResponse.json({ error: "Invalid locale or section key" }, { status: 400 });
    }
    if (!body.data || typeof body.data !== "object") {
      return NextResponse.json({ error: "Section data must be an object" }, { status: 400 });
    }

    await updateSection(locale, sectionKey, body.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PUT /api/admin/sections error:", err);
    return NextResponse.json({ error: "Failed to save section" }, { status: 500 });
  }
}
