import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { createMediaAsset, findMediaBySha256 } from "@/lib/cms";
import {
  ALLOWED_MEDIA_FOLDERS,
  putValidatedImageToR2,
  validateAndHashFont,
  validateAndHashImage,
} from "@/lib/r2";
import { verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const rawFolder = String(formData.get("folder") || "general");
    const kind = String(formData.get("kind") || "");
    const isFont = kind === "font" || rawFolder === "fonts";
    const folder = isFont
      ? "fonts"
      : ALLOWED_MEDIA_FOLDERS.has(rawFolder)
        ? rawFolder
        : "general";
    const altText = String(formData.get("altText") || "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: isFont ? "Font file is required" : "Image file is required" },
        { status: 400 }
      );
    }

    const validated = isFont
      ? await validateAndHashFont(file)
      : await validateAndHashImage(file);

    // Deduplicate: if exact same file bytes were already uploaded, reuse existing asset!
    const existing = await findMediaBySha256(validated.sha256);
    if (existing) {
      return NextResponse.json({
        ok: true,
        reused: true,
        url: existing.url,
        asset: existing,
      });
    }

    const uploaded = await putValidatedImageToR2({
      buffer: validated.buffer,
      ext: validated.ext,
      mime: validated.mime,
      folder,
    });

    const asset = await createMediaAsset({
      url: uploaded.url,
      r2Key: uploaded.key,
      sha256: validated.sha256,
      originalName: validated.originalName,
      folder,
      mimeType: validated.mime,
      sizeBytes: validated.size,
      altText,
    });

    return NextResponse.json({
      ok: true,
      reused: false,
      url: asset.url,
      asset,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
