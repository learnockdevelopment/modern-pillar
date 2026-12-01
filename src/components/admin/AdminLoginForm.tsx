"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

interface Props {
  needsSetup: boolean;
  logoMarkUrl: string;
}

export function AdminLoginForm({ needsSetup, logoMarkUrl }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const endpoint = needsSetup ? "/api/auth/setup" : "/api/auth/login";
    setBusy(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          password: form.get("password"),
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Authentication failed");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="adm-auth">
      <div className="adm-auth__card">
        <div className="adm-auth__head">
          <img src={logoMarkUrl} alt="" />
          <h1>{needsSetup ? "Create Admin Account" : "Modern Pillar CMS"}</h1>
        </div>
        <p className="adm-auth__sub">
          {needsSetup
            ? "No administrator exists yet. Set up your primary admin credentials (minimum 10-character password). Setup locks automatically afterwards."
            : "Sign in to manage English & Arabic content, projects, R2 media assets, theme colors, and client enquiries."}
        </p>
        <form onSubmit={handleSubmit}>
          {needsSetup && (
            <div className="adm-field">
              <label>Full Name</label>
              <input name="name" required placeholder="Admin Name" />
            </div>
          )}
          <div className="adm-field">
            <label>Email</label>
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="admin@modernpillar.com"
            />
          </div>
          <div className="adm-field">
            <label>Password</label>
            <input
              name="password"
              type="password"
              required
              minLength={needsSetup ? 10 : 1}
              autoComplete={needsSetup ? "new-password" : "current-password"}
              placeholder={needsSetup ? "At least 10 characters" : "••••••••••"}
            />
          </div>
          {error && <p className="adm-err">{error}</p>}
          <button
            className="adm-btn adm-btn--gold"
            style={{ width: "100%", marginTop: 8 }}
            disabled={busy}
          >
            {busy ? "Please wait…" : needsSetup ? "Initialize CMS & Sign In" : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
