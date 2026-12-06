import { NextRequest, NextResponse } from "next/server";
import { createEnquiry, getSiteSettings } from "@/lib/cms";
import { sendEnquiryNotification } from "@/lib/mail";
import { checkRateLimit, getClientIp, hashIp, verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`enquiry:${ip}`, 8, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json()) as {
      fullName?: string;
      phone?: string;
      email?: string;
      service?: string;
      scopes?: unknown;
      details?: string;
      locale?: string;
    };

    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim();
    const phone = String(body.phone || "").trim();
    const service = String(body.service || "").trim();
    const details = String(body.details || "").trim();
    const locale = body.locale === "ar" ? "ar" : "en";
    const scopes = Array.isArray(body.scopes)
      ? body.scopes.map((s) => String(s).slice(0, 64))
      : [];

    if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Valid name and email are required." },
        { status: 400 }
      );
    }

    const id = await createEnquiry({
      fullName,
      phone,
      email,
      service,
      scopes,
      details,
      locale,
      ipHash: hashIp(ip),
    });

    // Send SMTP notification cleanly before returning (with error guard so saved enquiry still succeeds)
    try {
      const settings = await getSiteSettings();
      const to = settings.contact.notifyEmail || process.env.SMTP_USER || "";
      if (to) {
        const appUrl = (
          process.env.NEXT_PUBLIC_APP_URL || "https://www.modernpillar.net"
        ).replace(/\/$/, "");
        await sendEnquiryNotification({
          to,
          enquiryId: id,
          fullName,
          phone,
          email,
          service,
          scopes,
          details,
          locale,
          brandName: settings.brandName,
          logoMarkUrl: settings.logoMarkUrl,
          appUrl,
          theme: settings.theme,
        });
      }
    } catch (mailErr) {
      console.warn("Enquiry email notification skipped:", mailErr instanceof Error ? mailErr.message : mailErr);
    }

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error("POST /api/enquiries error:", err);
    return NextResponse.json({ error: "Could not save enquiry." }, { status: 500 });
  }
}
