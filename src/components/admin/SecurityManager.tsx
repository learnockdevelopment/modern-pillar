"use client";

import { useState, type FormEvent } from "react";
import type { AdminUser } from "@/lib/auth";
import { useAdminToast } from "./adminClient";

export function SecurityManager({ user }: { user: AdminUser }) {
  const [busy, setBusy] = useState(false);
  const { toast, notify } = useAdminToast();

  async function handlePasswordChange(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: fd.get("currentPassword"),
          newPassword: fd.get("newPassword"),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        notify(json.error || "Could not update password", true);
        return;
      }
      form.reset();
      notify("Password updated successfully");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="adm-top">
        <h2>Security & Admin Account</h2>
      </div>

      <div className="adm-grid">
        <div className="adm-card">
          <h3>Active Session</h3>
          <div className="adm-field">
            <label>Name</label>
            <input value={user.name} readOnly />
          </div>
          <div className="adm-field">
            <label>Email</label>
            <input value={user.email} readOnly />
          </div>
          <div className="adm-field">
            <label>Role</label>
            <input value={user.role} readOnly />
          </div>
          <p style={{ fontSize: 13, color: "#555b61", margin: 0 }}>
            Sessions are stored hashed in MySQL (`admin_sessions`) with HMAC-SHA256 signed HttpOnly cookies and automatic expiration.
          </p>
        </div>

        <div className="adm-card">
          <h3>Change Password</h3>
          <form onSubmit={handlePasswordChange}>
            <div className="adm-field">
              <label>Current Password</label>
              <input
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                required
              />
            </div>
            <div className="adm-field">
              <label>New Password (minimum 10 characters)</label>
              <input
                name="newPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={10}
              />
            </div>
            <button className="adm-btn adm-btn--gold" disabled={busy}>
              {busy ? "Updating…" : "Update Password"}
            </button>
          </form>
        </div>
      </div>

      {toast && (
        <div className={`adm-toast${toast.err ? " adm-toast--err" : ""}`}>{toast.msg}</div>
      )}
    </>
  );
}
