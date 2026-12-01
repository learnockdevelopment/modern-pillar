"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { EnquiryRecord } from "@/lib/cms";
import { useAdminToast } from "./adminClient";

type FilterStatus = "all" | "new" | "contacted" | "archived";

export function EnquiriesManager({ initialEnquiries }: { initialEnquiries: EnquiryRecord[] }) {
  const router = useRouter();
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>(initialEnquiries);
  const [filter, setFilter] = useState<FilterStatus>("all");
  const { toast, notify } = useAdminToast();

  const visible =
    filter === "all" ? enquiries : enquiries.filter((q) => q.status === filter);

  async function updateStatus(id: number, status: "new" | "contacted" | "archived") {
    const res = await fetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const json = (await res.json()) as { enquiries?: EnquiryRecord[] };
    if (res.ok && json.enquiries) {
      setEnquiries(json.enquiries);
      notify("Enquiry status updated");
      router.refresh();
    }
  }

  async function remove(id: number) {
    if (!confirm("Delete this enquiry permanently?")) return;
    const res = await fetch(`/api/admin/enquiries?id=${id}`, { method: "DELETE" });
    const json = (await res.json()) as { enquiries?: EnquiryRecord[] };
    if (res.ok && json.enquiries) {
      setEnquiries(json.enquiries);
      notify("Enquiry deleted");
      router.refresh();
    }
  }

  return (
    <>
      <div className="adm-top">
        <h2>Client Enquiries ({visible.length})</h2>
        <button className="adm-btn adm-btn--ghost" onClick={() => router.refresh()}>
          Refresh
        </button>
      </div>

      <div className="adm-tabs">
        {(["all", "new", "contacted", "archived"] as FilterStatus[]).map((st) => (
          <button
            key={st}
            className={filter === st ? "on" : ""}
            onClick={() => setFilter(st)}
          >
            {st.charAt(0).toUpperCase() + st.slice(1)} (
            {st === "all"
              ? enquiries.length
              : enquiries.filter((q) => q.status === st).length}
            )
          </button>
        ))}
      </div>

      <div className="adm-card">
        {visible.length === 0 ? (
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
              {visible.map((q) => (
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
      </div>

      {toast && (
        <div className={`adm-toast${toast.err ? " adm-toast--err" : ""}`}>{toast.msg}</div>
      )}
    </>
  );
}
