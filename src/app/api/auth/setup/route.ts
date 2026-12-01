import { NextRequest, NextResponse } from "next/server";
import { createAdminUser, createSessionForUser, hasAnyAdmin } from "@/lib/auth";
import { checkRateLimit, getClientIp, verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`setup:${ip}`, 5, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    if (await hasAnyAdmin()) {
      return NextResponse.json(
        { error: "Initial admin setup is already completed." },
        { status: 403 }
      );
    }

    const body = (await req.json()) as {
      email?: string;
      name?: string;
      password?: string;
    };

    const user = await createAdminUser({
      email: String(body.email || ""),
      name: String(body.name || "Administrator"),
      password: String(body.password || ""),
    });

    await createSessionForUser(user.id);
    return NextResponse.json({ ok: true, user });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Setup failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
