"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SiteSettingsRecord } from "@/lib/cms";
import { useAdminToast } from "./adminClient";
import { FontPickerField } from "./FontPickerField";
import { InfoTip } from "./InfoTip";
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
        <div className="adm-grid">
          <div className="adm-field">
            <label>
              <span>Brand Display Name</span>
              <InfoTip
                label="Brand Display Name"
                text="Text brand name shown in the top navbar, large footer wordmark, and admin sidebar."
              />
            </label>
            <input
              value={settings.brandName}
              onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
            />
          </div>
          <FontPickerField
            label="Brand Display Name Font"
            hint="Used for the Brand Display Name in the navbar and footer across the whole site. Leave empty for default."
            previewText={settings.brandName || "MODERN PILLAR"}
            value={settings.fonts.brandFontUrl}
            onChange={(url) =>
              setSettings((prev) => ({
                ...prev,
                fonts: { ...prev.fonts, brandFontUrl: url },
              }))
            }
            onNotify={notify}
          />
        </div>
        <div className="adm-grid">
          {(
            [
              [
                "logoUrl",
                "Full Logo (Loader)",
                "branding",
                "Logo shown on the full-screen dark preloader when the website opens.",
              ],
              [
                "logoMarkUrl",
                "Logo Mark (Navbar & Favicon)",
                "branding",
                "Square emblem shown next to Brand Display Name in the navbar and used as the browser tab favicon.",
              ],
              [
                "studioImageUrl",
                "Vision / Studio Section Image",
                "studio",
                "Photo shown in the Vision & Mission section (and used as the fallback background if 3D hero is disabled).",
              ],
              [
                "materialsImageUrl",
                "Materials Board Flat-Lay Image",
                "materials",
                "Interactive flat-lay photo in the Materials section where clickable material hotspots are placed.",
              ],
            ] as const
          ).map(([field, label, folder, hint]) => (
            <MediaPickerField
              key={field}
              label={label}
              hint={hint}
              value={settings[field]}
              folder={folder}
              onChange={(url) => setSettings((prev) => ({ ...prev, [field]: url }))}
              onNotify={notify}
            />
          ))}
        </div>
        <div className="adm-subcard">
          <h4 className="adm-row" style={{ gap: 8 }}>
            <span>Navbar Logo Size ({settings.logoMarkSize}px)</span>
            <InfoTip
              label="Navbar Logo Size"
              text="Controls the width and height in pixels of the Logo Mark inside the top navigation bar (16px to 192px, default 30px)."
            />
          </h4>
          <div className="adm-row" style={{ gap: 16 }}>
            <input
              type="range"
              min={16}
              max={192}
              step={1}
              value={settings.logoMarkSize}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  logoMarkSize: Number(e.target.value),
                }))
              }
              style={{ flex: 1, minWidth: 180 }}
            />
            <input
              type="number"
              min={16}
              max={192}
              value={settings.logoMarkSize}
              onChange={(e) => {
                const n = Number(e.target.value);
                setSettings((prev) => ({
                  ...prev,
                  logoMarkSize: Number.isFinite(n) ? Math.max(16, Math.min(192, Math.round(n))) : 30,
                }));
              }}
              style={{
                width: 82,
                padding: "8px 10px",
                borderRadius: 10,
                border: "1px solid rgba(42, 46, 50, .2)",
                background: "#fff",
              }}
            />
            <span style={{ fontSize: 13, color: "#555b61" }}>px (16–192)</span>
            {settings.logoMarkSize !== 30 && (
              <button
                type="button"
                className="adm-btn adm-btn--ghost"
                style={{ padding: "7px 12px", fontSize: 12.5 }}
                onClick={() => setSettings((prev) => ({ ...prev, logoMarkSize: 30 }))}
              >
                Reset (30px)
              </button>
            )}
          </div>
          <div
            className="adm-row"
            style={{
              marginTop: 12,
              padding: "10px 14px",
              borderRadius: 10,
              background: "#fff",
              border: "1px solid rgba(42, 46, 50, .12)",
            }}
          >
            <img
              src={settings.logoMarkUrl || "/media/logo-mark.png"}
              alt=""
              style={{
                width: settings.logoMarkSize,
                height: settings.logoMarkSize,
                objectFit: "contain",
              }}
            />
            <span style={{ fontSize: 15, letterSpacing: "0.2em", fontWeight: 500 }}>
              {settings.brandName || "MODERN PILLAR"}
            </span>
          </div>
        </div>
      </div>

      <div className="adm-card">
        <h3>Site Text Fonts</h3>
        <p style={{ margin: "0 0 16px", fontSize: 13.5, color: "#555b61" }}>
          Upload custom font files (.ttf, .otf, .woff, .woff2) for each text role across the site. Any role without an uploaded font keeps the default site typography.
        </p>
        <div className="adm-grid">
          {(
            [
              [
                "titleFontUrl",
                "Title Font",
                "Main hero headlines, section titles, project titles, and stat numbers.",
              ],
              [
                "subtitleFontUrl",
                "Sub Title Font",
                "Subtitles, eyebrows, card headings, step titles, and editorial quotes.",
              ],
              [
                "descriptionFontUrl",
                "Descriptions Font",
                "Intro descriptions, section paragraphs, card details, and taglines.",
              ],
              [
                "bodyFontUrl",
                "Normal Other Text Font",
                "Navigation links, buttons, form fields, labels, and general UI text.",
              ],
            ] as const
          ).map(([field, label, hint]) => (
            <FontPickerField
              key={field}
              label={label}
              hint={hint}
              value={settings.fonts[field]}
              onChange={(url) =>
                setSettings((prev) => ({
                  ...prev,
                  fonts: { ...prev.fonts, [field]: url },
                }))
              }
              onNotify={notify}
            />
          ))}
        </div>
      </div>

      <div className="adm-card">
        <h3 className="adm-row" style={{ gap: 8 }}>
          <span>Brand Theme Colors</span>
          <InfoTip
            label="Brand Theme Colors"
            text="Global color tokens applied across backgrounds, text ink, dark sections, and gold accents on the public website."
          />
        </h3>
        <div className="adm-grid3">
          {(
            Object.entries(settings.theme) as [keyof SiteSettingsRecord["theme"], string][]
          ).map(([k, val]) => {
            const colorHints: Record<keyof SiteSettingsRecord["theme"], string> = {
              bg: "Primary light page background and daylight hero backdrop.",
              bg2: "Secondary warm neutral background (used in Materials section).",
              paper: "Card and form surface color.",
              ink: "Primary dark text and button fill color.",
              ink2: "Secondary body and description text color.",
              ink3: "Muted caption and label text color.",
              gold: "Primary brand gold accent (highlights, badges, footer wordmark, 3D glow).",
              goldDeep: "Deep gold accent used on dots, borders, and focus rings.",
              goldBright: "Bright hover gold highlight on dark backgrounds.",
              goldInk: "Readable dark-gold text color on light surfaces.",
              night: "Dark section background (loader, Before/After, Clients, Footer, Dusk hero).",
              cream: "Light text color used on dark night surfaces.",
            };
            return (
              <div className="adm-field" key={k}>
                <label>
                  <span>{k}</span>
                  <InfoTip text={colorHints[k]} label={k} />
                </label>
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
            );
          })}
        </div>
      </div>

      <div className="adm-card">
        <h3 className="adm-row" style={{ gap: 8 }}>
          <span>Contact Details & Lead Notifications</span>
          <InfoTip
            label="Contact Details"
            text="Public contact information displayed in the Contact section and the recipient email for website enquiry alerts."
          />
        </h3>
        <div className="adm-grid">
          {(
            [
              ["phone", "Phone Number", "Phone number displayed in the Contact section."],
              ["email", "Public Email", "Public contact email displayed on the website."],
              ["addressEn", "Office Address (EN)", "Office location text shown on the English site."],
              ["addressAr", "Office Address (AR)", "Office location text shown on the Arabic site."],
              ["whatsapp", "WhatsApp Link / Number", "WhatsApp contact link or number displayed on the Contact section."],
              [
                "notifyEmail",
                "Enquiry Alert Email (SMTP Recipient)",
                "Email address that receives styled email notifications whenever a visitor submits the contact form.",
              ],
              ["facebook", "Facebook URL", "If filled, includes Facebook in the Contact section's Social row."],
              ["instagram", "Instagram URL", "If filled, includes Instagram in the Contact section's Social row."],
              ["linkedin", "LinkedIn URL", "If filled, includes LinkedIn in the Contact section's Social row."],
            ] as const
          ).map(([k, label, hint]) => (
            <div className="adm-field" key={k}>
              <label>
                <span>{label}</span>
                <InfoTip text={hint} label={label} />
              </label>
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
