import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import {
  getAllEnquiries,
  getAllMaterialSpots,
  getAllProjects,
  getSectionsByLocale,
  getSiteSettings,
} from "@/lib/cms";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [settings, sectionsEn, sectionsAr, projects, materialSpots, enquiries] =
      await Promise.all([
        getSiteSettings(),
        getSectionsByLocale("en"),
        getSectionsByLocale("ar"),
        getAllProjects(false),
        getAllMaterialSpots(),
        getAllEnquiries(),
      ]);

    return NextResponse.json({
      user: admin,
      settings,
      sections: { en: sectionsEn, ar: sectionsAr },
      projects,
      materialSpots,
      enquiries,
    });
  } catch (err) {
    console.error("GET /api/admin/bootstrap error:", err);
    return NextResponse.json({ error: "Failed to load CMS data" }, { status: 500 });
  }
}
