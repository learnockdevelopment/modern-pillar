import { NextRequest, NextResponse } from "next/server";
import { getFromR2 } from "@/lib/r2";

export const dynamic = "force-dynamic";

const ALLOWED_FONT_KEY = /^modern-pillar\/fonts\/[a-zA-Z0-9_-]+\.(ttf|otf|woff|woff2)$/i;

const MIME_BY_EXT: Record<string, string> = {
  ttf: "font/ttf",
  otf: "font/otf",
  woff: "font/woff",
  woff2: "font/woff2",
};

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ key: string[] }> }
) {
  const { key: segments } = await context.params;
  const key = (segments || []).join("/");

  const match = key.match(ALLOWED_FONT_KEY);
  if (!match) {
    return NextResponse.json({ error: "Font not found" }, { status: 404 });
  }

  const file = await getFromR2(key);
  if (!file) {
    return NextResponse.json({ error: "Font not found" }, { status: 404 });
  }

  const ext = match[1].toLowerCase();
  const contentType = MIME_BY_EXT[ext] || file.contentType || "application/octet-stream";

  return new NextResponse(Buffer.from(file.body), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

