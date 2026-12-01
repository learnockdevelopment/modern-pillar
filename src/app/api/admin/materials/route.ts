import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import {
  deleteMaterialSpot,
  getAllMaterialSpots,
  upsertMaterialSpot,
  type MaterialSpotRecord,
} from "@/lib/cms";
import { verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

async function saveSpot(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<MaterialSpotRecord>;
    const posX = /^\d+(\.\d+)?%$/.test(String(body.posX || "")) ? String(body.posX) : "50%";
    const posY = /^\d+(\.\d+)?%$/.test(String(body.posY || "")) ? String(body.posY) : "50%";

    const id = await upsertMaterialSpot({
      id: body.id ? Number(body.id) : undefined,
      sortOrder: Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : 0,
      posX,
      posY,
      nameEn: String(body.nameEn || "").trim().slice(0, 200),
      nameAr: String(body.nameAr || "").trim().slice(0, 200),
      srcEn: String(body.srcEn || "").trim().slice(0, 250),
      srcAr: String(body.srcAr || "").trim().slice(0, 250),
      useEn: String(body.useEn || "").trim().slice(0, 300),
      useAr: String(body.useAr || "").trim().slice(0, 300),
    });

    const materialSpots = await getAllMaterialSpots();
    return NextResponse.json({ ok: true, id, materialSpots });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save material spot";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  return saveSpot(req);
}

export async function PUT(req: NextRequest) {
  return saveSpot(req);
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
    return NextResponse.json({ error: "Valid spot id is required" }, { status: 400 });
  }
  await deleteMaterialSpot(id);
  const materialSpots = await getAllMaterialSpots();
  return NextResponse.json({ ok: true, materialSpots });
}
