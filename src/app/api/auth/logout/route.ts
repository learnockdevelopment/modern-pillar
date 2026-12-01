import { NextRequest, NextResponse } from "next/server";
import { logoutCurrentAdmin } from "@/lib/auth";
import { verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  await logoutCurrentAdmin();
  return NextResponse.json({ ok: true });
}
