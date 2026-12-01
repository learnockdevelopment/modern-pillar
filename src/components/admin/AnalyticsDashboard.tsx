"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type {
  AnalyticsRange,
  AnalyticsSummary,
  BreakdownItem,
  RecentVisitRecord,
} from "@/lib/analytics";
import type { PaginatedResult } from "@/lib/cms";
import { useAdminToast } from "./adminClient";
import { AdminPagination, useServerTableNav } from "./AdminPagination";

const RANGES: { key: AnalyticsRange; label: string }[] = [
  { key: "7d", label: "Last 7 Days" },
  { key: "30d", label: "Last 30 Days" },
  { key: "90d", label: "Last 90 Days" },
  { key: "all", label: "All Time" },
];

function formatDuration(sec: number): string {
  if (!sec || sec < 1) return "0s";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function BreakdownCard({ title, items, emptyText }: { title: string; items: BreakdownItem[]; emptyText?: string }) {
  return (
    <div className="adm-card" style={{ marginBottom: 0 }}>
      <h3>{title}</h3>
      {items.length === 0 ? (
        <p style={{ margin: 0, fontSize: 13.5, color: "#7d848b" }}>
          {emptyText || "No data recorded in this period yet."}
        </p>
      ) : (
        <div className="adm-bars">
          {items.map((item) => (
            <div key={item.label} className="adm-bar-row">
              <div className="adm-bar-head">
                <strong>{item.label}</strong>
                <span>
                  {item.count} ({item.pct}%)
                </span>
              </div>
              <div className="adm-bar-track">
                <div className="adm-bar-fill" style={{ width: `${Math.max(2, item.pct)}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AnalyticsDashboard({
  summary,
  visitsPaginated,
  initialLocale,
  initialDevice,
  initialQuery,
}: {
  summary: AnalyticsSummary;
  visitsPaginated: PaginatedResult<RecentVisitRecord>;
  initialLocale: "all" | "en" | "ar";
  initialDevice: "all" | "desktop" | "mobile" | "tablet";
  initialQuery: string;
}) {
  const router = useRouter();
  const { updateParams } = useServerTableNav();
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [busy, setBusy] = useState(false);
  const { toast, notify } = useAdminToast();

  useEffect(() => {
    setSearchInput(initialQuery);
  }, [initialQuery]);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    updateParams({ q: searchInput.trim() || null });
  }

  const maxDaily = Math.max(1, ...summary.daily.map((d) => d.visits));

  async function handleClear() {
    if (!confirm("Clear all recorded visit analytics from MySQL? This cannot be undone.")) {
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/admin/analytics", { method: "DELETE" });
      if (!res.ok) {
        notify("Could not clear analytics", true);
        return;
      }
      notify("All visit analytics cleared");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="adm-top">
        <h2>Visit Analytics</h2>
        <div className="adm-row">
          <a
            href={`/api/admin/analytics?range=${summary.range}&format=csv`}
            className="adm-btn adm-btn--gold"
          >
            Export CSV
          </a>
          <button
            type="button"
            className="adm-btn adm-btn--ghost"
            onClick={() => router.refresh()}
          >
            Refresh
          </button>
          <button
            type="button"
            className="adm-btn adm-btn--danger"
            disabled={busy || summary.totalVisits === 0}
            onClick={handleClear}
          >
            Clear Data
          </button>
        </div>
      </div>

      <div className="adm-tabs">
        {RANGES.map((r) => (
          <Link
            key={r.key}
            href={`/admin/analytics?range=${r.key}`}
            className={summary.range === r.key ? "on" : ""}
          >
            {r.label}
          </Link>
        ))}
      </div>

      {/* KPI ROW */}
      <div className="adm-kpis adm-kpis--6">
        <div className="adm-kpi">
          <span>Total Visits</span>
          <strong>{summary.totalVisits}</strong>
          <small>{summary.todayVisits} today</small>
        </div>
        <div className="adm-kpi">
          <span>Unique Visitors</span>
          <strong>{summary.uniqueVisitors}</strong>
          <small>Privacy-hashed</small>
        </div>
        <div className="adm-kpi">
          <span>Avg. Time on Page</span>
          <strong>{formatDuration(summary.avgDurationSec)}</strong>
          <small>Active engagement</small>
        </div>
        <div className="adm-kpi">
          <span>Avg. Scroll Depth</span>
          <strong>{summary.avgScrollPct}%</strong>
          <small>Of full page</small>
        </div>
        <div className="adm-kpi">
          <span>Enquiries</span>
          <strong>{summary.enquiriesInRange}</strong>
          <small>In selected range</small>
        </div>
        <div className="adm-kpi">
          <span>Conversion Rate</span>
          <strong>{summary.conversionRatePct}%</strong>
          <small>Enquiries / Visitors</small>
        </div>
      </div>

      {/* DAILY TREND CHART */}
      <div className="adm-card">
        <div className="adm-row" style={{ justifyContent: "space-between", marginBottom: 14 }}>
          <h3 style={{ margin: 0 }}>Daily Visits & Unique Visitors</h3>
          <div className="adm-row" style={{ fontSize: 12.5, color: "#555b61" }}>
            <span className="adm-legend"><i style={{ background: "#f9cc04" }} /> Visits</span>
            <span className="adm-legend"><i style={{ background: "#2a2e32" }} /> Unique</span>
          </div>
        </div>
        {summary.daily.length === 0 ? (
          <p style={{ margin: 0, color: "#7d848b", fontSize: 14 }}>
            No visits recorded in this period yet. Visit `/` or `/ar` and refresh to see live data!
          </p>
        ) : (
          <div className="adm-chart">
            {summary.daily.map((pt) => {
              const visitH = Math.max(4, Math.round((pt.visits / maxDaily) * 140));
              const uniqH = Math.max(3, Math.round((pt.uniqueVisitors / maxDaily) * 140));
              return (
                <div
                  key={pt.day}
                  className="adm-chart__col"
                  title={`${pt.day}: ${pt.visits} visits, ${pt.uniqueVisitors} unique`}
                >
                  <div className="adm-chart__bars">
                    <span className="adm-chart__v" style={{ height: visitH }} />
                    <span className="adm-chart__u" style={{ height: uniqH }} />
                  </div>
                  <small>{pt.day.slice(5)}</small>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* BREAKDOWNS */}
      <div className="adm-grid" style={{ marginBottom: 18 }}>
        <BreakdownCard title="Language Split" items={summary.byLocale} />
        <BreakdownCard title="Devices" items={summary.byDevice} />
        <BreakdownCard title="Top Traffic Sources / Referrers" items={summary.byReferrer} />
        <BreakdownCard title="Countries" items={summary.byCountry} />
        <BreakdownCard title="Browsers" items={summary.byBrowser} />
        <BreakdownCard title="Operating Systems" items={summary.byOs} />
      </div>

      {summary.byCampaign.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <BreakdownCard title="UTM Marketing Campaigns" items={summary.byCampaign} />
        </div>
      )}

      {/* RECENT VISITS LOG */}
      <div className="adm-card">
        <h3>Visits Log ({visitsPaginated.total})</h3>
        <div className="adm-filterbar">
          <form className="adm-filterbar__form" onSubmit={handleSearch}>
            <input
              type="search"
              placeholder="Search path, country, city, referrer, browser, UTM…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <select
              value={initialLocale}
              onChange={(e) => updateParams({ locale: e.target.value })}
            >
              <option value="all">All Languages</option>
              <option value="en">English (/)</option>
              <option value="ar">Arabic (/ar)</option>
            </select>
            <select
              value={initialDevice}
              onChange={(e) => updateParams({ device: e.target.value })}
            >
              <option value="all">All Devices</option>
              <option value="desktop">Desktop</option>
              <option value="mobile">Mobile</option>
              <option value="tablet">Tablet</option>
            </select>
            <button type="submit" className="adm-btn adm-btn--ghost">
              Search
            </button>
            {(initialQuery || initialLocale !== "all" || initialDevice !== "all") && (
              <button
                type="button"
                className="adm-btn adm-btn--ghost"
                onClick={() => {
                  setSearchInput("");
                  updateParams({ q: null, locale: null, device: null });
                }}
              >
                Reset
              </button>
            )}
          </form>
        </div>

        {visitsPaginated.items.length === 0 ? (
          <p style={{ margin: 0, color: "#7d848b", fontSize: 14 }}>
            No visit records match the current filter.
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Page</th>
                  <th>Location</th>
                  <th>Device / Browser</th>
                  <th>Source</th>
                  <th>Engagement</th>
                </tr>
              </thead>
              <tbody>
                {visitsPaginated.items.map((v) => (
                  <tr key={v.id}>
                    <td style={{ fontSize: 12.5, whiteSpace: "nowrap" }}>
                      {new Date(v.createdAt).toLocaleString()}
                    </td>
                    <td>
                      <strong>{v.path}</strong>
                      <div style={{ fontSize: 12, color: "#7d848b" }}>{v.locale.toUpperCase()}</div>
                    </td>
                    <td>
                      {v.country}
                      {v.city ? <div style={{ fontSize: 12, color: "#7d848b" }}>{v.city}</div> : null}
                    </td>
                    <td>
                      <span style={{ textTransform: "capitalize" }}>{v.deviceType}</span> · {v.browser}
                      <div style={{ fontSize: 12, color: "#7d848b" }}>
                        {v.os}
                        {v.screenSize ? ` · ${v.screenSize}` : ""}
                      </div>
                    </td>
                    <td>
                      {v.referrerHost}
                      {v.utmSource ? (
                        <div style={{ fontSize: 12, color: "#b88600" }}>
                          utm: {v.utmSource}
                          {v.utmCampaign ? ` / ${v.utmCampaign}` : ""}
                        </div>
                      ) : null}
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <strong>{formatDuration(v.durationSec)}</strong>
                      <div style={{ fontSize: 12, color: "#7d848b" }}>
                        Scroll {v.maxScrollPct}%
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <AdminPagination
          total={visitsPaginated.total}
          page={visitsPaginated.page}
          pageSize={visitsPaginated.pageSize}
          totalPages={visitsPaginated.totalPages}
          pageSizeOptions={[15, 30, 50]}
        />
      </div>

      {toast && (
        <div className={`adm-toast${toast.err ? " adm-toast--err" : ""}`}>{toast.msg}</div>
      )}
    </>
  );
}
