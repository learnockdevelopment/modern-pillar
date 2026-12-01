import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin, updateAdminPassword } from "@/lib/auth";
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
    const body = (await req.json()) as { currentPassword?: string; newPassword?: string };
    const ok = await updateAdminPassword(
      admin.id,
      String(body.currentPassword || ""),
      String(body.newPassword || "")
    );
    if (!ok) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Password update failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
