import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { deleteProject, getAllProjects, upsertProject, type ProjectRecord } from "@/lib/cms";
import { isSafeAssetUrl, verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

async function saveProject(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<ProjectRecord>;
    if (!body.beforeImageUrl || !isSafeAssetUrl(body.beforeImageUrl)) {
      return NextResponse.json({ error: "Valid before image URL is required" }, { status: 400 });
    }
    if (!body.afterImageUrl || !isSafeAssetUrl(body.afterImageUrl)) {
      return NextResponse.json({ error: "Valid after image URL is required" }, { status: 400 });
    }

    const id = await upsertProject({
      id: body.id ? Number(body.id) : undefined,
      slug: String(body.slug || body.titleEn || `project-${Date.now()}`),
      sortOrder: Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : 0,
      isPublished: body.isPublished !== false,
      days: Math.max(1, Math.min(999, Number(body.days) || 60)),
      focus: Math.max(0, Math.min(100, Number(body.focus) || 50)),
      beforeImageUrl: body.beforeImageUrl,
      afterImageUrl: body.afterImageUrl,
      titleEn: String(body.titleEn || "").trim().slice(0, 200),
      titleAr: String(body.titleAr || "").trim().slice(0, 200),
      whereEn: String(body.whereEn || "").trim().slice(0, 300),
      whereAr: String(body.whereAr || "").trim().slice(0, 300),
      beforeAltEn: String(body.beforeAltEn || "").trim().slice(0, 400),
      beforeAltAr: String(body.beforeAltAr || "").trim().slice(0, 400),
      afterAltEn: String(body.afterAltEn || "").trim().slice(0, 400),
      afterAltAr: String(body.afterAltAr || "").trim().slice(0, 400),
      notesEn: Array.isArray(body.notesEn) ? body.notesEn : [],
      notesAr: Array.isArray(body.notesAr) ? body.notesAr : [],
    });

    const projects = await getAllProjects(false);
    return NextResponse.json({ ok: true, id, projects });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save project";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  return saveProject(req);
}

export async function PUT(req: NextRequest) {
  return saveProject(req);
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Valid project id is required" }, { status: 400 });
  }
  await deleteProject(id);
  const projects = await getAllProjects(false);
  return NextResponse.json({ ok: true, projects });
}
