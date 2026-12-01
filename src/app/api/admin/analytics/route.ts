import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import {
  clearAllVisits,
  getAnalyticsSummary,
  type AnalyticsRange,
} from "@/lib/analytics";
import { verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

function parseRange(raw: string | null): AnalyticsRange {
  if (raw === "7d" || raw === "30d" || raw === "90d" || raw === "all") return raw;
  return "30d";
}

function csvCell(val: string | number): string {
  const s = String(val ?? "");
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET(req: NextRequest) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const range = parseRange(req.nextUrl.searchParams.get("range"));
  const format = req.nextUrl.searchParams.get("format");
  const summary = await getAnalyticsSummary(range);

  if (format === "csv") {
    const header = [
      "ID",
      "Timestamp",
      "Path",
      "Locale",
      "Country",
      "City",
      "Device",
      "Browser",
      "OS",
      "Screen",
      "Referrer",
      "UTM Source",
      "UTM Campaign",
      "Duration (s)",
      "Max Scroll (%)",
    ].join(",");

    const lines = summary.recentVisits.map((v) =>
      [
        v.id,
        v.createdAt,
        v.path,
        v.locale,
        v.country,
        v.city,
        v.deviceType,
        v.browser,
        v.os,
        v.screenSize,
        v.referrerHost,
        v.utmSource,
        v.utmCampaign,
        v.durationSec,
        v.maxScrollPct,
      ]
        .map(csvCell)
        .join(",")
    );

    return new NextResponse([header, ...lines].join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="modern-pillar-visits-${range}.csv"`,
      },
    });
  }

  return NextResponse.json(summary);
}

export async function DELETE(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await clearAllVisits();
  return NextResponse.json({ ok: true });
}
