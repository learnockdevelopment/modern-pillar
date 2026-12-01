import { NextResponse } from "next/server";
import { getCurrentAdmin, hasAnyAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [anyAdmin, user] = await Promise.all([hasAnyAdmin(), getCurrentAdmin()]);
    return NextResponse.json({
      authenticated: Boolean(user),
      needsSetup: !anyAdmin,
      user,
    });
  } catch (err) {
    console.error("GET /api/auth/me error:", err);
    return NextResponse.json({ error: "Database connection failed" }, { status: 500 });
  }
}
