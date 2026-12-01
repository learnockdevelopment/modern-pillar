import { NextRequest, NextResponse } from "next/server";
import {
  extractReferrerHost,
  parseUserAgent,
  recordVisit,
  signVisitId,
  updateVisitEngagement,
  verifyVisitSignature,
} from "@/lib/analytics";
import { checkRateLimit, getClientIp, hashIp, verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`visit:${ip}`, 60, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limited" }, { status: 429 });
  }

  try {
    const rawText = await req.text();
    if (!rawText || rawText.length > 4096) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }
    const body = JSON.parse(rawText) as {
      action?: string;
      visitId?: number;
      token?: string;
      durationSec?: number;
      maxScrollPct?: number;
      sessionId?: string;
      path?: string;
      locale?: string;
      referrer?: string;
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
      screenSize?: string;
    };

    // Engagement beacon update for an existing visit
    if (body.action === "engage") {
      const visitId = Number(body.visitId);
      const token = String(body.token || "");
      if (!Number.isInteger(visitId) || visitId <= 0 || !verifyVisitSignature(visitId, token)) {
        return NextResponse.json({ error: "Invalid visit token" }, { status: 403 });
      }
      await updateVisitEngagement({
        visitId,
        durationSec: Number(body.durationSec) || 0,
        maxScrollPct: Number(body.maxScrollPct) || 0,
      });
      return NextResponse.json({ ok: true });
    }

    const ua = req.headers.get("user-agent") || "";
    const { deviceType, browser, os } = parseUserAgent(ua);
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
    const referrerHost = extractReferrerHost(String(body.referrer || ""), host);

    const country =
      req.headers.get("x-vercel-ip-country") ||
      req.headers.get("cf-ipcountry") ||
      "Unknown";
    const rawCity = req.headers.get("x-vercel-ip-city") || "";
    const city = rawCity ? decodeURIComponent(rawCity) : "";

    const rawPath = String(body.path || "/").split("?")[0].slice(0, 255);
    const safePath = rawPath.startsWith("/") ? rawPath : "/";
    const locale = body.locale === "ar" ? "ar" : "en";
    const screenSize = /^\d{2,5}x\d{2,5}$/.test(String(body.screenSize || ""))
      ? String(body.screenSize)
      : "";

    const visitorHash = hashIp(`${ip}|${ua}`);
    const visitId = await recordVisit({
      visitorHash,
      sessionId: String(body.sessionId || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64),
      path: safePath,
      locale,
      referrerHost,
      utmSource: String(body.utmSource || "").trim().slice(0, 100),
      utmMedium: String(body.utmMedium || "").trim().slice(0, 100),
      utmCampaign: String(body.utmCampaign || "").trim().slice(0, 120),
      deviceType,
      browser,
      os,
      country: country.slice(0, 64),
      city: city.slice(0, 100),
      screenSize,
    });

    return NextResponse.json({
      ok: true,
      visitId,
      token: signVisitId(visitId),
    });
  } catch (err) {
    console.error("POST /api/analytics/visit error:", err);
    return NextResponse.json({ error: "Could not record visit" }, { status: 500 });
  }
}
