"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SiteSettingsRecord } from "@/lib/cms";
import { useAdminToast } from "./adminClient";
import { MediaPickerField } from "./MediaPickerField";

export function SettingsEditor({ initialSettings }: { initialSettings: SiteSettingsRecord }) {
  const router = useRouter();
  const [settings, setSettings] = useState<SiteSettingsRecord>(initialSettings);
  const [busy, setBusy] = useState(false);
  const { toast, notify } = useAdminToast();

  async function handleSave() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const json = (await res.json()) as { settings?: SiteSettingsRecord; error?: string };
      if (!res.ok) {
        notify(json.error || "Failed to save settings", true);
        return;
      }
      if (json.settings) setSettings(json.settings);
      notify("Settings saved live to MySQL");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="adm-top">
        <h2>Branding, Theme & Contact</h2>
        <button className="adm-btn adm-btn--gold" onClick={handleSave} disabled={busy}>
          {busy ? "Saving…" : "Save All Settings"}
        </button>
      </div>

      <div className="adm-card">
        <h3>Brand Identity & Cloudflare R2 Media</h3>
        <div className="adm-field">
          <label>Brand Display Name</label>
          <input
            value={settings.brandName}
            onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
          />
        </div>
        <div className="adm-grid">
          {(
            [
              ["logoUrl", "Full Logo (Loader)", "branding"],
              ["logoMarkUrl", "Logo Mark (Navbar & Favicon)", "branding"],
              ["studioImageUrl", "Vision / Studio Section Image", "studio"],
              ["materialsImageUrl", "Materials Board Flat-Lay Image", "materials"],
            ] as const
          ).map(([field, label, folder]) => (
            <MediaPickerField
              key={field}
              label={label}
              value={settings[field]}
              folder={folder}
              onChange={(url) => setSettings((prev) => ({ ...prev, [field]: url }))}
              onNotify={notify}
            />
          ))}
        </div>
      </div>

      <div className="adm-card">
        <h3>Brand Theme Colors</h3>
        <div className="adm-grid3">
          {(
            Object.entries(settings.theme) as [keyof SiteSettingsRecord["theme"], string][]
          ).map(([k, val]) => (
            <div className="adm-field" key={k}>
              <label>{k}</label>
              <div className="adm-color">
                <input
                  type="color"
                  value={val}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      theme: { ...settings.theme, [k]: e.target.value },
                    })
                  }
                />
                <input
                  value={val}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      theme: { ...settings.theme, [k]: e.target.value },
                    })
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="adm-card">
        <h3>Contact Details & Lead Notifications</h3>
        <div className="adm-grid">
          {(
            [
              ["phone", "Phone Number"],
              ["email", "Public Email"],
              ["addressEn", "Office Address (EN)"],
              ["addressAr", "Office Address (AR)"],
              ["whatsapp", "WhatsApp Link / Number"],
              ["notifyEmail", "Enquiry Alert Email (SMTP Recipient)"],
              ["facebook", "Facebook URL"],
              ["instagram", "Instagram URL"],
              ["linkedin", "LinkedIn URL"],
            ] as const
          ).map(([k, label]) => (
            <div className="adm-field" key={k}>
              <label>{label}</label>
              <input
                dir={k === "addressAr" ? "rtl" : undefined}
                value={settings.contact[k]}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    contact: { ...settings.contact, [k]: e.target.value },
                  })
                }
              />
            </div>
          ))}
        </div>
      </div>

      {toast && (
        <div className={`adm-toast${toast.err ? " adm-toast--err" : ""}`}>{toast.msg}</div>
      )}
    </>
  );
}
