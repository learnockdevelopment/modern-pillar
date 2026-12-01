"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { EnquiryRecord, PaginatedResult } from "@/lib/cms";
import { useAdminToast } from "./adminClient";
import { AdminPagination, useServerTableNav } from "./AdminPagination";

type FilterStatus = "all" | "new" | "contacted" | "archived";

export function EnquiriesManager({
  paginated,
  counts,
  initialQuery,
  initialStatus,
  initialLocale,
}: {
  paginated: PaginatedResult<EnquiryRecord>;
  counts: { all: number; new: number; contacted: number; archived: number };
  initialQuery: string;
  initialStatus: FilterStatus;
  initialLocale: "all" | "en" | "ar";
}) {
  const router = useRouter();
  const { updateParams } = useServerTableNav();
  const [searchInput, setSearchInput] = useState(initialQuery);
  const { toast, notify } = useAdminToast();

  useEffect(() => {
    setSearchInput(initialQuery);
  }, [initialQuery]);

  async function updateStatus(id: number, status: "new" | "contacted" | "archived") {
    const res = await fetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      notify("Enquiry status updated");
      router.refresh();
    }
  }

  async function remove(id: number) {
    if (!confirm("Delete this enquiry permanently?")) return;
    const res = await fetch(`/api/admin/enquiries?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Enquiry deleted");
      router.refresh();
    }
  }

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    updateParams({ q: searchInput.trim() || null });
  }

  return (
    <>
      <div className="adm-top">
        <h2>Client Enquiries ({counts.all})</h2>
        <button className="adm-btn adm-btn--ghost" onClick={() => router.refresh()}>
          Refresh
        </button>
      </div>

      <div className="adm-tabs">
        {(["all", "new", "contacted", "archived"] as FilterStatus[]).map((st) => (
          <button
            key={st}
            className={initialStatus === st ? "on" : ""}
            onClick={() => updateParams({ status: st })}
          >
            {st.charAt(0).toUpperCase() + st.slice(1)} ({counts[st]})
          </button>
        ))}
      </div>

      <div className="adm-card">
        <div className="adm-filterbar">
          <form className="adm-filterbar__form" onSubmit={handleSearch}>
            <input
              type="search"
              placeholder="Search name, email, phone, service, or details…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <select
              value={initialLocale}
              onChange={(e) => updateParams({ locale: e.target.value })}
            >
              <option value="all">All Languages</option>
              <option value="en">English (EN)</option>
              <option value="ar">Arabic (AR)</option>
            </select>
            <button type="submit" className="adm-btn adm-btn--ghost">
              Search
            </button>
            {(initialQuery || initialStatus !== "all" || initialLocale !== "all") && (
              <button
                type="button"
                className="adm-btn adm-btn--ghost"
                onClick={() => {
                  setSearchInput("");
                  updateParams({ q: null, status: null, locale: null });
                }}
              >
                Reset
              </button>
            )}
          </form>
        </div>

        {paginated.items.length === 0 ? (
          <p style={{ color: "#555b61", margin: 0 }}>No enquiries match this filter.</p>
        ) : (
          <table className="adm-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Service & Scope</th>
                <th>Details</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.items.map((q) => (
                <tr key={q.id}>
                  <td>
                    <strong>{q.fullName}</strong>
                    <div style={{ fontSize: 13, color: "#555b61" }}>{q.email}</div>
                    {q.phone && <div style={{ fontSize: 13 }}>{q.phone}</div>}
                    <div style={{ fontSize: 11.5, color: "#7d848b", marginTop: 4 }}>
                      {new Date(q.createdAt).toLocaleString()} · {q.locale.toUpperCase()}
                    </div>
                  </td>
                  <td>
                    <div>{q.service || "—"}</div>
                    {q.scopes.length > 0 && (
                      <div style={{ fontSize: 12, color: "#555b61", marginTop: 4 }}>
                        {q.scopes.join(", ")}
                      </div>
                    )}
                  </td>
                  <td style={{ maxWidth: 280, whiteSpace: "pre-wrap" }}>
                    {q.details || "—"}
                  </td>
                  <td>
                    <span className={`adm-status adm-status--${q.status}`}>{q.status}</span>
                  </td>
                  <td>
                    <div className="adm-row">
                      <select
                        value={q.status}
                        onChange={(e) =>
                          updateStatus(
                            q.id,
                            e.target.value as "new" | "contacted" | "archived"
                          )
                        }
                        style={{ padding: "6px 8px", borderRadius: 8 }}
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="archived">Archived</option>
                      </select>
                      <button
                        className="adm-btn adm-btn--danger"
                        onClick={() => remove(q.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <AdminPagination
          total={paginated.total}
          page={paginated.page}
          pageSize={paginated.pageSize}
          totalPages={paginated.totalPages}
        />
      </div>

      {toast && (
        <div className={`adm-toast${toast.err ? " adm-toast--err" : ""}`}>{toast.msg}</div>
      )}
    </>
  );
}
