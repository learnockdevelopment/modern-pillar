import crypto from "crypto";
import type { RowDataPacket } from "mysql2/promise";
import { dbExecute, dbQuery } from "./db";
import { ensureDatabaseReady } from "./schema";
import { normalizePagination, type PaginatedResult } from "./cms";

export type AnalyticsRange = "7d" | "30d" | "90d" | "all";

export interface BreakdownItem {
  label: string;
  count: number;
  pct: number;
}

export interface DailyVisitPoint {
  day: string;
  visits: number;
  uniqueVisitors: number;
}

export interface RecentVisitRecord {
  id: number;
  path: string;
  locale: string;
  referrerHost: string;
  utmSource: string;
  utmCampaign: string;
  deviceType: string;
  browser: string;
  os: string;
  country: string;
  city: string;
  screenSize: string;
  durationSec: number;
  maxScrollPct: number;
  createdAt: string;
}

export interface AnalyticsSummary {
  range: AnalyticsRange;
  totalVisits: number;
  uniqueVisitors: number;
  todayVisits: number;
  avgDurationSec: number;
  avgScrollPct: number;
  enquiriesInRange: number;
  conversionRatePct: number;
  daily: DailyVisitPoint[];
  byLocale: BreakdownItem[];
  byDevice: BreakdownItem[];
  byBrowser: BreakdownItem[];
  byOs: BreakdownItem[];
  byReferrer: BreakdownItem[];
  byCountry: BreakdownItem[];
  byCampaign: BreakdownItem[];
  recentVisits: RecentVisitRecord[];
}

export function parseUserAgent(uaRaw: string): {
  deviceType: "desktop" | "mobile" | "tablet" | "bot";
  browser: string;
  os: string;
} {
  const ua = uaRaw || "";
  if (/bot|crawl|spider|slurp|mediapartners|facebookexternalhit|lighthouse|headless|preview/i.test(ua)) {
    return { deviceType: "bot", browser: "Bot", os: "Bot" };
  }

  let deviceType: "desktop" | "mobile" | "tablet" = "desktop";
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(ua)) {
    deviceType = "tablet";
  } else if (/mobi|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(ua)) {
    deviceType = "mobile";
  }

  let browser = "Other";
  if (/edg\//i.test(ua)) browser = "Edge";
  else if (/opr\/|opera/i.test(ua)) browser = "Opera";
  else if (/firefox|fxios/i.test(ua)) browser = "Firefox";
  else if (/chrome|crios/i.test(ua) && !/edg\//i.test(ua)) browser = "Chrome";
  else if (/safari/i.test(ua) && !/chrome|crios|android/i.test(ua)) browser = "Safari";

  let os = "Other";
  if (/iphone|ipad|ipod/i.test(ua)) os = "iOS";
  else if (/android/i.test(ua)) os = "Android";
  else if (/mac os x|macintosh/i.test(ua)) os = "macOS";
  else if (/windows/i.test(ua)) os = "Windows";
  else if (/linux/i.test(ua)) os = "Linux";

  return { deviceType, browser, os };
}

export function extractReferrerHost(referrer: string, ownHost: string): string {
  const trimmed = (referrer || "").trim();
  if (!trimmed) return "Direct";
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();
    const own = ownHost.split(":")[0].replace(/^www\./i, "").toLowerCase();
    if (!host || host === own) return "Direct";
    return host.slice(0, 160);
  } catch {
    return "Direct";
  }
}

export function signVisitId(visitId: number): string {
  const secret = process.env.NEXTAUTH_SECRET || process.env.DATABASE_ENCRYPTION_KEY || "mp-visit-key";
  return crypto.createHmac("sha256", secret).update(`visit:${visitId}`).digest("hex").slice(0, 32);
}

export function verifyVisitSignature(visitId: number, sig: string): boolean {
  if (!sig || sig.length !== 32) return false;
  const expected = signVisitId(visitId);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function recordVisit(input: {
  visitorHash: string;
  sessionId: string;
  path: string;
  locale: string;
  referrerHost: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  deviceType: "desktop" | "mobile" | "tablet" | "bot";
  browser: string;
  os: string;
  country: string;
  city: string;
  screenSize: string;
}): Promise<number> {
  await ensureDatabaseReady();
  const res = await dbExecute(
    `INSERT INTO site_visits
      (visitor_hash, session_id, path, locale, referrer_host, utm_source, utm_medium, utm_campaign,
       device_type, browser, os, country, city, screen_size)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.visitorHash.slice(0, 64),
      input.sessionId.slice(0, 64),
      input.path.slice(0, 255),
      input.locale.slice(0, 8),
      input.referrerHost.slice(0, 160),
      input.utmSource.slice(0, 100),
      input.utmMedium.slice(0, 100),
      input.utmCampaign.slice(0, 120),
      input.deviceType,
      input.browser.slice(0, 64),
      input.os.slice(0, 64),
      input.country.slice(0, 64),
      input.city.slice(0, 100),
      input.screenSize.slice(0, 32),
    ]
  );
  return res.insertId;
}

export async function updateVisitEngagement(input: {
  visitId: number;
  durationSec: number;
  maxScrollPct: number;
}): Promise<void> {
  await ensureDatabaseReady();
  const dur = Math.max(0, Math.min(7200, Math.round(input.durationSec)));
  const scroll = Math.max(0, Math.min(100, Math.round(input.maxScrollPct)));
  await dbExecute(
    `UPDATE site_visits
     SET duration_sec = GREATEST(duration_sec, ?),
         max_scroll_pct = GREATEST(max_scroll_pct, ?)
     WHERE id = ?`,
    [dur, scroll, input.visitId]
  );
}

export async function getTotalVisitsCount(): Promise<number> {
  await ensureDatabaseReady();
  const rows = await dbQuery<RowDataPacket[]>(
    "SELECT COUNT(*) AS cnt FROM site_visits WHERE device_type != 'bot'"
  );
  return Number(rows[0]?.cnt ?? 0);
}

export async function clearAllVisits(): Promise<void> {
  await ensureDatabaseReady();
  await dbExecute("DELETE FROM site_visits");
}

export async function getVisitsPaginated(opts: {
  range?: AnalyticsRange;
  locale?: "all" | "en" | "ar";
  device?: "all" | "desktop" | "mobile" | "tablet";
  q?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<RecentVisitRecord>> {
  await ensureDatabaseReady();
  const clauses: string[] = ["device_type != 'bot'"];
  const params: (string | number)[] = [];

  const daysMap: Record<AnalyticsRange, number | null> = {
    "7d": 7,
    "30d": 30,
    "90d": 90,
    all: null,
  };
  const days = daysMap[opts.range || "30d"];
  if (days) {
    clauses.push("created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)");
    params.push(days);
  }
  if (opts.locale && opts.locale !== "all") {
    clauses.push("locale = ?");
    params.push(opts.locale);
  }
  if (opts.device && opts.device !== "all") {
    clauses.push("device_type = ?");
    params.push(opts.device);
  }
  if (opts.q && opts.q.trim()) {
    const like = `%${opts.q.trim()}%`;
    clauses.push(
      "(path LIKE ? OR country LIKE ? OR city LIKE ? OR referrer_host LIKE ? OR browser LIKE ? OR os LIKE ? OR utm_source LIKE ? OR utm_campaign LIKE ?)"
    );
    params.push(like, like, like, like, like, like, like, like);
  }

  const where = `WHERE ${clauses.join(" AND ")}`;
  const countRows = await dbQuery<RowDataPacket[]>(
    `SELECT COUNT(*) AS cnt FROM site_visits ${where}`,
    params
  );
  const total = Number(countRows[0]?.cnt ?? 0);
  const { pageSize, page: rawPage } = normalizePagination(opts.page, opts.pageSize, 15);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(rawPage, totalPages);
  const offset = (page - 1) * pageSize;

  const rows = await dbQuery<RowDataPacket[]>(
    `SELECT id, path, locale, referrer_host, utm_source, utm_campaign, device_type,
            browser, os, country, city, screen_size, duration_sec, max_scroll_pct, created_at
     FROM site_visits ${where}
     ORDER BY created_at DESC, id DESC
     LIMIT ${pageSize} OFFSET ${offset}`,
    params
  );

  return {
    items: rows.map((r) => ({
      id: Number(r.id),
      path: String(r.path),
      locale: String(r.locale),
      referrerHost: String(r.referrer_host || "Direct"),
      utmSource: String(r.utm_source || ""),
      utmCampaign: String(r.utm_campaign || ""),
      deviceType: String(r.device_type || "desktop"),
      browser: String(r.browser || "Other"),
      os: String(r.os || "Other"),
      country: String(r.country || "Unknown"),
      city: String(r.city || ""),
      screenSize: String(r.screen_size || ""),
      durationSec: Number(r.duration_sec ?? 0),
      maxScrollPct: Number(r.max_scroll_pct ?? 0),
      createdAt: new Date(r.created_at).toISOString(),
    })),
    total,
    page,
    pageSize,
    totalPages,
  };
}

function toBreakdown(rows: RowDataPacket[], total: number): BreakdownItem[] {
  return rows.map((r) => {
    const count = Number(r.cnt ?? 0);
    return {
      label: String(r.label || "Unknown"),
      count,
      pct: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
    };
  });
}

export async function getAnalyticsSummary(
  range: AnalyticsRange = "30d"
): Promise<AnalyticsSummary> {
  await ensureDatabaseReady();

  const daysMap: Record<AnalyticsRange, number | null> = {
    "7d": 7,
    "30d": 30,
    "90d": 90,
    all: null,
  };
  const days = daysMap[range];
  const whereVisit = days
    ? "WHERE device_type != 'bot' AND created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)"
    : "WHERE device_type != 'bot'";
  const whereEnq = days
    ? "WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)"
    : "";
  const params = days ? [days] : [];

  const [
    totalsRows,
    todayRows,
    enqRows,
    dailyRows,
    localeRows,
    deviceRows,
    browserRows,
    osRows,
    refRows,
    countryRows,
    campaignRows,
    recentRows,
  ] = await Promise.all([
    dbQuery<RowDataPacket[]>(
      `SELECT
         COUNT(*) AS total_visits,
         COUNT(DISTINCT visitor_hash) AS unique_visitors,
         COALESCE(AVG(NULLIF(duration_sec, 0)), 0) AS avg_dur,
         COALESCE(AVG(max_scroll_pct), 0) AS avg_scroll
       FROM site_visits ${whereVisit}`,
      params
    ),
    dbQuery<RowDataPacket[]>(
      "SELECT COUNT(*) AS cnt FROM site_visits WHERE device_type != 'bot' AND created_at >= CURDATE()"
    ),
    dbQuery<RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt FROM enquiries ${whereEnq}`,
      params
    ),
    dbQuery<RowDataPacket[]>(
      `SELECT
         DATE_FORMAT(created_at, '%Y-%m-%d') AS day,
         COUNT(*) AS visits,
         COUNT(DISTINCT visitor_hash) AS unique_visitors
       FROM site_visits ${whereVisit}
       GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
       ORDER BY day ASC`,
      params
    ),
    dbQuery<RowDataPacket[]>(
      `SELECT
         CASE WHEN locale = 'ar' THEN 'Arabic (/ar)' ELSE 'English (/)' END AS label,
         COUNT(*) AS cnt
       FROM site_visits ${whereVisit}
       GROUP BY locale
       ORDER BY cnt DESC`,
      params
    ),
    dbQuery<RowDataPacket[]>(
      `SELECT device_type AS label, COUNT(*) AS cnt
       FROM site_visits ${whereVisit}
       GROUP BY device_type
       ORDER BY cnt DESC`,
      params
    ),
    dbQuery<RowDataPacket[]>(
      `SELECT browser AS label, COUNT(*) AS cnt
       FROM site_visits ${whereVisit}
       GROUP BY browser
       ORDER BY cnt DESC LIMIT 8`,
      params
    ),
    dbQuery<RowDataPacket[]>(
      `SELECT os AS label, COUNT(*) AS cnt
       FROM site_visits ${whereVisit}
       GROUP BY os
       ORDER BY cnt DESC LIMIT 8`,
      params
    ),
    dbQuery<RowDataPacket[]>(
      `SELECT referrer_host AS label, COUNT(*) AS cnt
       FROM site_visits ${whereVisit}
       GROUP BY referrer_host
       ORDER BY cnt DESC LIMIT 10`,
      params
    ),
    dbQuery<RowDataPacket[]>(
      `SELECT country AS label, COUNT(*) AS cnt
       FROM site_visits ${whereVisit}
       GROUP BY country
       ORDER BY cnt DESC LIMIT 10`,
      params
    ),
    dbQuery<RowDataPacket[]>(
      `SELECT CONCAT(utm_source, IF(utm_campaign != '', CONCAT(' / ', utm_campaign), '')) AS label,
              COUNT(*) AS cnt
       FROM site_visits
       ${whereVisit} AND utm_source != ''
       GROUP BY label
       ORDER BY cnt DESC LIMIT 10`,
      params
    ),
    dbQuery<RowDataPacket[]>(
      `SELECT id, path, locale, referrer_host, utm_source, utm_campaign, device_type,
              browser, os, country, city, screen_size, duration_sec, max_scroll_pct, created_at
       FROM site_visits ${whereVisit}
       ORDER BY created_at DESC LIMIT 50`,
      params
    ),
  ]);

  const totalVisits = Number(totalsRows[0]?.total_visits ?? 0);
  const uniqueVisitors = Number(totalsRows[0]?.unique_visitors ?? 0);
  const todayVisits = Number(todayRows[0]?.cnt ?? 0);
  const avgDurationSec = Math.round(Number(totalsRows[0]?.avg_dur ?? 0));
  const avgScrollPct = Math.round(Number(totalsRows[0]?.avg_scroll ?? 0));
  const enquiriesInRange = Number(enqRows[0]?.cnt ?? 0);
  const conversionRatePct =
    uniqueVisitors > 0
      ? Math.round((enquiriesInRange / uniqueVisitors) * 1000) / 10
      : 0;

  return {
    range,
    totalVisits,
    uniqueVisitors,
    todayVisits,
    avgDurationSec,
    avgScrollPct,
    enquiriesInRange,
    conversionRatePct,
    daily: dailyRows.map((r) => ({
      day: String(r.day),
      visits: Number(r.visits ?? 0),
      uniqueVisitors: Number(r.unique_visitors ?? 0),
    })),
    byLocale: toBreakdown(localeRows, totalVisits),
    byDevice: toBreakdown(deviceRows, totalVisits),
    byBrowser: toBreakdown(browserRows, totalVisits),
    byOs: toBreakdown(osRows, totalVisits),
    byReferrer: toBreakdown(refRows, totalVisits),
    byCountry: toBreakdown(countryRows, totalVisits),
    byCampaign: toBreakdown(campaignRows, totalVisits),
    recentVisits: recentRows.map((r) => ({
      id: Number(r.id),
      path: String(r.path),
      locale: String(r.locale),
      referrerHost: String(r.referrer_host || "Direct"),
      utmSource: String(r.utm_source || ""),
      utmCampaign: String(r.utm_campaign || ""),
      deviceType: String(r.device_type || "desktop"),
      browser: String(r.browser || "Other"),
      os: String(r.os || "Other"),
      country: String(r.country || "Unknown"),
      city: String(r.city || ""),
      screenSize: String(r.screen_size || ""),
      durationSec: Number(r.duration_sec ?? 0),
      maxScrollPct: Number(r.max_scroll_pct ?? 0),
      createdAt: new Date(r.created_at).toISOString(),
    })),
  };
}
