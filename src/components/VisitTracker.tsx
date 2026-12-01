"use client";

import { useEffect } from "react";
import type { Locale } from "@/content/siteContent";

declare global {
  interface Window {
    __mpVisitState?: {
      key: string;
      at: number;
      visitId?: number;
      token?: string;
    };
  }
}

function getOrCreateSessionId(): string {
  try {
    const existing = sessionStorage.getItem("mp_sid");
    if (existing) return existing;
    const sid =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem("mp_sid", sid);
    return sid;
  } catch {
    return "";
  }
}

export function VisitTracker({ locale }: { locale: Locale }) {
  useEffect(() => {
    const path = window.location.pathname || "/";
    const dedupeKey = `${path}|${locale}`;
    const now = Date.now();

    // Prevent React StrictMode double-mount from recording two visits within 3 seconds
    if (
      window.__mpVisitState &&
      window.__mpVisitState.key === dedupeKey &&
      now - window.__mpVisitState.at < 3000
    ) {
      return;
    }

    const state = { key: dedupeKey, at: now, visitId: undefined as number | undefined, token: undefined as string | undefined };
    window.__mpVisitState = state;

    const params = new URLSearchParams(window.location.search);
    const startedAt = Date.now();
    let maxScrollPct = 0;

    const measureScroll = () => {
      const doc = document.documentElement;
      const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / scrollable) * 100)));
      if (pct > maxScrollPct) maxScrollPct = pct;
    };

    const sendEngagement = () => {
      if (!state.visitId || !state.token) return;
      measureScroll();
      const durationSec = Math.round((Date.now() - startedAt) / 1000);
      const payload = JSON.stringify({
        action: "engage",
        visitId: state.visitId,
        token: state.token,
        durationSec,
        maxScrollPct,
      });
      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/analytics/visit", blob);
      } else {
        fetch("/api/analytics/visit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      }
    };

    fetch("/api/analytics/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: getOrCreateSessionId(),
        path,
        locale,
        referrer: document.referrer || "",
        utmSource: params.get("utm_source") || "",
        utmMedium: params.get("utm_medium") || "",
        utmCampaign: params.get("utm_campaign") || "",
        screenSize: `${window.screen.width}x${window.screen.height}`,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { visitId?: number; token?: string } | null) => {
        if (data?.visitId && data?.token) {
          state.visitId = data.visitId;
          state.token = data.token;
        }
      })
      .catch(() => {});

    window.addEventListener("scroll", measureScroll, { passive: true });
    const onVisibility = () => {
      if (document.visibilityState === "hidden") sendEngagement();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", sendEngagement);
    const heartbeat = window.setInterval(() => {
      if (document.visibilityState === "visible") sendEngagement();
    }, 20000);

    return () => {
      window.removeEventListener("scroll", measureScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", sendEngagement);
      window.clearInterval(heartbeat);
    };
  }, [locale]);

  return null;
}
