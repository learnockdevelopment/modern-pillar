import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import {
  deleteMediaAssetRecord,
  getAllMediaAssets,
  getMediaAssetsPaginated,
  updateMediaAssetMeta,
} from "@/lib/cms";
import { ALLOWED_MEDIA_FOLDERS, deleteFromR2 } from "@/lib/r2";
import { verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const folder = req.nextUrl.searchParams.get("folder") || "all";
  const rawKind = req.nextUrl.searchParams.get("kind") || "all";
  const kind = rawKind === "image" || rawKind === "font" ? rawKind : "all";
  const q = req.nextUrl.searchParams.get("q") || "";
  const page = Number(req.nextUrl.searchParams.get("page") || "1");
  const pageSize = Number(req.nextUrl.searchParams.get("pageSize") || "12");
  const result = await getMediaAssetsPaginated({ folder, kind, q, page, pageSize });
  return NextResponse.json({
    assets: result.items,
    pagination: {
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
    },
    folderCounts: result.folderCounts,
    allCount: result.allCount,
  });
}

export async function PATCH(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    id?: number;
    originalName?: string;
    altText?: string;
    folder?: string;
  };
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Valid media id is required" }, { status: 400 });
  }

  const folder =
    body.folder && ALLOWED_MEDIA_FOLDERS.has(body.folder) ? body.folder : undefined;

  await updateMediaAssetMeta(id, {
    originalName: body.originalName !== undefined ? String(body.originalName).trim() : undefined,
    altText: body.altText !== undefined ? String(body.altText).trim() : undefined,
    folder,
  });

  const assets = await getAllMediaAssets();
  return NextResponse.json({ ok: true, assets });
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
    return NextResponse.json({ error: "Valid media id is required" }, { status: 400 });
  }

  const removed = await deleteMediaAssetRecord(id);
  if (removed?.r2Key) {
    await deleteFromR2(removed.r2Key).catch((err) => {
      console.warn("R2 object delete warning:", err?.message || err);
    });
  }

  const assets = await getAllMediaAssets();
  return NextResponse.json({ ok: true, assets });
}
