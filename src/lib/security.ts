import crypto from "crypto";
import type { NextRequest } from "next/server";

const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const list = (rateBuckets.get(key) || []).filter((t) => t > cutoff);

  if (list.length >= maxRequests) {
    const oldest = list[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateBuckets.set(key, list);
    return { allowed: false, retryAfterSec };
  }

  list.push(now);
  rateBuckets.set(key, list);

  // Occasional pruning to avoid unbounded memory growth
  if (rateBuckets.size > 2000) {
    for (const [k, v] of rateBuckets.entries()) {
      const kept = v.filter((t) => t > cutoff);
      if (kept.length === 0) rateBuckets.delete(k);
      else rateBuckets.set(k, kept);
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim();
  return "unknown";
}

export function hashIp(ip: string): string {
  const secret = process.env.DATABASE_ENCRYPTION_KEY || process.env.NEXTAUTH_SECRET || "mp-fallback-key";
  return crypto.createHmac("sha256", secret).update(ip).digest("hex");
}

export function verifySameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // Non-browser or same-origin navigation without Origin header
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!host) return false;
  try {
    const parsed = new URL(origin);
    if (parsed.host === host) return true;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL;
    if (appUrl && new URL(appUrl).host === parsed.host) return true;
    return false;
  } catch {
    return false;
  }
}

export function isSafeAssetUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const u = new URL(trimmed);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export function sanitizeHex(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
