"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Locale } from "@/content/siteContent";
import { useAdminToast } from "./adminClient";

const SECTION_LABELS: { key: string; label: string }[] = [
  { key: "hero", label: "Hero" },
  { key: "about", label: "About & Stats" },
  { key: "work_header", label: "Work Header" },
  { key: "services", label: "Services & Timeline" },
  { key: "materials_header", label: "Materials Header" },
  { key: "vision", label: "Vision & Mission" },
  { key: "why_us", label: "Why Modern Pillar" },
  { key: "clients", label: "Clients / Quotes" },
  { key: "contact_copy", label: "Contact Copy & Form" },
  { key: "nav", label: "Navigation & Loader" },
  { key: "footer", label: "Footer" },
  { key: "meta", label: "SEO Metadata" },
];

interface Props {
  locale: Locale;
  sectionKey: string;
  initialData: Record<string, unknown>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyData = Record<string, any>;

export function SectionEditor({ locale, sectionKey, initialData }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<AnyData>(() => structuredClone(initialData || {}));
  const [busy, setBusy] = useState(false);
  const { toast, notify } = useAdminToast();
  const textDir = locale === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    setForm(structuredClone(initialData || {}));
  }, [initialData, locale, sectionKey]);

  function setField(key: string, value: unknown) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function setNested(parent: string, key: string, value: unknown) {
    setForm((prev) => ({
      ...prev,
      [parent]: { ...(prev[parent] || {}), [key]: value },
    }));
  }

  async function handleSave() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/sections", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, sectionKey, data: form }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        notify(json.error || "Failed to save section", true);
        return;
      }
      notify(`Saved ${sectionKey} (${locale.toUpperCase()})`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const activeMeta = SECTION_LABELS.find((s) => s.key === sectionKey);

  const renderInput = (
    label: string,
    value: string,
    onChange: (v: string) => void,
    opts?: { multiline?: boolean; ltr?: boolean; type?: string }
  ) => (
    <div className="adm-field">
      <label>{label}</label>
      {opts?.multiline ? (
        <textarea
          dir={opts?.ltr ? "ltr" : textDir}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          type={opts?.type || "text"}
          dir={opts?.ltr ? "ltr" : textDir}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );

  return (
    <>
      <div className="adm-top">
        <h2>Content Sections ({locale.toUpperCase()})</h2>
        <div className="adm-row">
          <Link
            href={`/admin/sections?locale=en&section=${sectionKey}`}
            className={`adm-btn ${locale === "en" ? "adm-btn--gold" : "adm-btn--ghost"}`}
          >
            English (LTR)
          </Link>
          <Link
            href={`/admin/sections?locale=ar&section=${sectionKey}`}
            className={`adm-btn ${locale === "ar" ? "adm-btn--gold" : "adm-btn--ghost"}`}
          >
            العربية (RTL)
          </Link>
          <button className="adm-btn" onClick={handleSave} disabled={busy}>
            {busy ? "Saving…" : "Save Section"}
          </button>
        </div>
      </div>

      <div className="adm-tabs">
        {SECTION_LABELS.map((s) => (
          <Link
            key={s.key}
            href={`/admin/sections?locale=${locale}&section=${s.key}`}
            className={sectionKey === s.key ? "on" : ""}
          >
            {s.label}
          </Link>
        ))}
      </div>

      <div className="adm-card">
        <h3>
          {activeMeta?.label ?? sectionKey} — {locale === "ar" ? "العربية (RTL)" : "English (LTR)"}
        </h3>

        {/* ---------------- HERO ---------------- */}
        {sectionKey === "hero" && (
          <>
            {renderInput("Eyebrow Tag", form.eyebrow, (v) => setField("eyebrow", v))}
            <div className="adm-grid3">
              {renderInput("Headline (Before Italic)", form.headlineBefore, (v) =>
                setField("headlineBefore", v)
              )}
              {renderInput("Headline (Highlighted)", form.headlineEm, (v) =>
                setField("headlineEm", v)
              )}
              {renderInput("Headline (After Italic)", form.headlineAfter, (v) =>
                setField("headlineAfter", v)
              )}
            </div>
            {renderInput("Intro Description (Lede)", form.lede, (v) => setField("lede", v), {
              multiline: true,
            })}
            <div className="adm-grid">
              {renderInput("Primary Button Label", form.primaryCta, (v) =>
                setField("primaryCta", v)
              )}
              {renderInput("Secondary Button Label", form.secondaryCta, (v) =>
                setField("secondaryCta", v)
              )}
            </div>

            <div className="adm-subcard">
              <h4>Dusk Scroll Reveal Copy</h4>
              {renderInput("Dusk Eyebrow", form.duskEyebrow, (v) => setField("duskEyebrow", v))}
              <div className="adm-grid3">
                {renderInput("Dusk Headline (Before)", form.duskBefore, (v) =>
                  setField("duskBefore", v)
                )}
                {renderInput("Dusk Headline (Highlighted)", form.duskEm, (v) =>
                  setField("duskEm", v)
                )}
                {renderInput("Dusk Headline (After)", form.duskAfter, (v) =>
                  setField("duskAfter", v)
                )}
              </div>
              {renderInput("Scroll Cue Label", form.cue, (v) => setField("cue", v))}
            </div>

            <div className="adm-subcard">
              <h4>4 Scroll Phase Captions & Progress Rail</h4>
              <div className="adm-grid">
                {((form.rail as string[]) || ["", "", "", ""]).map((railLabel, idx) => (
                  <div key={idx} className="adm-item">
                    <strong>Phase 0{idx + 1}</strong>
                    {renderInput("Progress Rail Label", railLabel, (v) => {
                      const next = [...((form.rail as string[]) || [])];
                      next[idx] = v;
                      setField("rail", next);
                    })}
                    {renderInput("Caption Title", form.caps?.[idx]?.[0] ?? "", (v) => {
                      const next = ((form.caps as [string, string][]) || []).map((c) => [...c]);
                      if (!next[idx]) next[idx] = ["", ""];
                      next[idx][0] = v;
                      setField("caps", next);
                    })}
                    {renderInput(
                      "Caption Description",
                      form.caps?.[idx]?.[1] ?? "",
                      (v) => {
                        const next = ((form.caps as [string, string][]) || []).map((c) => [...c]);
                        if (!next[idx]) next[idx] = ["", ""];
                        next[idx][1] = v;
                        setField("caps", next);
                      },
                      { multiline: true }
                    )}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ---------------- ABOUT & STATS ---------------- */}
        {sectionKey === "about" && (
          <>
            {renderInput("Eyebrow", form.eyebrow, (v) => setField("eyebrow", v))}
            {renderInput("About Statement Paragraph", form.statement, (v) => setField("statement", v), {
              multiline: true,
            })}
            <div className="adm-subcard">
              <div className="adm-row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
                <h4 style={{ margin: 0 }}>Key Statistics</h4>
                <button
                  type="button"
                  className="adm-btn adm-btn--ghost"
                  onClick={() =>
                    setField("stats", [...((form.stats as { label: string; count: number }[]) || []), { label: "", count: 0 }])
                  }
                >
                  + Add Stat
                </button>
              </div>
              <div className="adm-grid">
                {((form.stats as { label: string; count: number }[]) || []).map((st, idx) => (
                  <div key={idx} className="adm-item">
                    <div className="adm-row" style={{ justifyContent: "space-between" }}>
                      <strong>Stat #{idx + 1}</strong>
                      <button
                        type="button"
                        className="adm-btn adm-btn--danger"
                        style={{ padding: "5px 10px", fontSize: 12 }}
                        onClick={() =>
                          setField(
                            "stats",
                            (form.stats as { label: string; count: number }[]).filter((_, i) => i !== idx)
                          )
                        }
                      >
                        Remove
                      </button>
                    </div>
                    {renderInput("Label", st.label, (v) => {
                      const next = [...form.stats];
                      next[idx] = { ...next[idx], label: v };
                      setField("stats", next);
                    })}
                    {renderInput("Counter Number", String(st.count ?? 0), (v) => {
                      const next = [...form.stats];
                      next[idx] = { ...next[idx], count: Number(v) || 0 };
                      setField("stats", next);
                    }, { type: "number", ltr: true })}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ---------------- WORK HEADER ---------------- */}
        {sectionKey === "work_header" && (
          <>
            {renderInput("Eyebrow", form.eyebrow, (v) => setField("eyebrow", v))}
            <div className="adm-grid">
              {renderInput("Heading Line 1", form.headingLine1, (v) => setField("headingLine1", v))}
              {renderInput("Heading Highlighted", form.headingEm, (v) => setField("headingEm", v))}
            </div>
            {renderInput("Section Intro Note", form.note, (v) => setField("note", v), {
              multiline: true,
            })}
            <div className="adm-grid">
              {renderInput("Before Badge Label", form.beforeTag, (v) => setField("beforeTag", v))}
              {renderInput("After Badge Label", form.afterTag, (v) => setField("afterTag", v))}
              {renderInput("Site Day Counter Label", form.siteDayLabel, (v) =>
                setField("siteDayLabel", v)
              )}
              {renderInput("Drag Compare Hint", form.dragHint, (v) => setField("dragHint", v))}
            </div>
          </>
        )}

        {/* ---------------- SERVICES & TIMELINE ---------------- */}
        {sectionKey === "services" && (
          <>
            {renderInput("Eyebrow", form.eyebrow, (v) => setField("eyebrow", v))}
            <div className="adm-grid">
              {renderInput("Heading Line 1", form.headingLine1, (v) => setField("headingLine1", v))}
              {renderInput("Heading Highlighted", form.headingEm, (v) => setField("headingEm", v))}
            </div>
            {renderInput("Intro Description", form.lede, (v) => setField("lede", v), {
              multiline: true,
            })}
            {renderInput("Timeline Week Prefix (e.g. Week / الأسبوع)", form.weekPrefix, (v) =>
              setField("weekPrefix", v)
            )}

            <div className="adm-subcard">
              <h4>21-Week Gantt Timeline Bars</h4>
              <div className="adm-grid">
                {((form.bars as { from: number; to: number; label: string }[]) || []).map(
                  (bar, idx) => (
                    <div key={idx} className="adm-item">
                      <strong>Bar 0{idx + 1}</strong>
                      {renderInput("Bar Label", bar.label, (v) => {
                        const next = [...form.bars];
                        next[idx] = { ...next[idx], label: v };
                        setField("bars", next);
                      })}
                      <div className="adm-grid">
                        {renderInput("From Week (0–20)", String(bar.from), (v) => {
                          const next = [...form.bars];
                          next[idx] = { ...next[idx], from: Number(v) || 0 };
                          setField("bars", next);
                        }, { type: "number", ltr: true })}
                        {renderInput("To Week (1–21)", String(bar.to), (v) => {
                          const next = [...form.bars];
                          next[idx] = { ...next[idx], to: Number(v) || 1 };
                          setField("bars", next);
                        }, { type: "number", ltr: true })}
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>

            <div className="adm-subcard">
              <div className="adm-row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
                <h4 style={{ margin: 0 }}>Service Cards</h4>
                <button
                  type="button"
                  className="adm-btn adm-btn--ghost"
                  onClick={() =>
                    setField("steps", [
                      ...((form.steps as { num: string; title: string; description: string }[]) || []),
                      { num: "", title: "", description: "" },
                    ])
                  }
                >
                  + Add Service
                </button>
              </div>
              <div className="adm-grid">
                {((form.steps as { num: string; title: string; description: string }[]) || []).map(
                  (step, idx) => (
                    <div key={idx} className="adm-item">
                      <div className="adm-row" style={{ justifyContent: "space-between" }}>
                        <strong>Service #{idx + 1}</strong>
                        <button
                          type="button"
                          className="adm-btn adm-btn--danger"
                          style={{ padding: "5px 10px", fontSize: 12 }}
                          onClick={() =>
                            setField(
                              "steps",
                              form.steps.filter((_: unknown, i: number) => i !== idx)
                            )
                          }
                        >
                          Remove
                        </button>
                      </div>
                      {renderInput("Number / Kicker", step.num, (v) => {
                        const next = [...form.steps];
                        next[idx] = { ...next[idx], num: v };
                        setField("steps", next);
                      })}
                      {renderInput("Service Title", step.title, (v) => {
                        const next = [...form.steps];
                        next[idx] = { ...next[idx], title: v };
                        setField("steps", next);
                      })}
                      {renderInput(
                        "Description",
                        step.description,
                        (v) => {
                          const next = [...form.steps];
                          next[idx] = { ...next[idx], description: v };
                          setField("steps", next);
                        },
                        { multiline: true }
                      )}
                    </div>
                  )
                )}
              </div>
            </div>
          </>
        )}

        {/* ---------------- MATERIALS HEADER ---------------- */}
        {sectionKey === "materials_header" && (
          <>
            {renderInput("Eyebrow", form.eyebrow, (v) => setField("eyebrow", v))}
            <div className="adm-grid">
              {renderInput("Heading Line 1", form.headingLine1, (v) => setField("headingLine1", v))}
              {renderInput("Heading Highlighted", form.headingEm, (v) => setField("headingEm", v))}
            </div>
            {renderInput("Intro Description", form.lede, (v) => setField("lede", v), {
              multiline: true,
            })}
            {renderInput("Materials Image Alt Text", form.imgAlt, (v) => setField("imgAlt", v))}
          </>
        )}

        {/* ---------------- VISION & MISSION ---------------- */}
        {sectionKey === "vision" && (
          <>
            {renderInput("Eyebrow", form.eyebrow, (v) => setField("eyebrow", v))}
            <div className="adm-grid">
              {renderInput("Heading Line 1", form.headingLine1, (v) => setField("headingLine1", v))}
              {renderInput("Heading Highlighted", form.headingEm, (v) => setField("headingEm", v))}
            </div>
            {renderInput("Mission Paragraph", form.mission, (v) => setField("mission", v), {
              multiline: true,
            })}
            {renderInput("Vision Blockquote", form.visionQuote, (v) => setField("visionQuote", v), {
              multiline: true,
            })}
            <div className="adm-grid">
              {renderInput("Quote Attribution Name", form.citeName, (v) => setField("citeName", v))}
              {renderInput("Quote Attribution Label", form.citeRole, (v) => setField("citeRole", v))}
            </div>
            {renderInput("Studio Image Alt Text", form.imgAlt, (v) => setField("imgAlt", v))}
          </>
        )}

        {/* ---------------- WHY MODERN PILLAR ---------------- */}
        {sectionKey === "why_us" && (
          <>
            {renderInput("Eyebrow", form.eyebrow, (v) => setField("eyebrow", v))}
            <div className="adm-grid">
              {renderInput("Heading Line 1", form.headingLine1, (v) => setField("headingLine1", v))}
              {renderInput("Heading Highlighted", form.headingEm, (v) => setField("headingEm", v))}
            </div>
            <div className="adm-subcard">
              <div className="adm-row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
                <h4 style={{ margin: 0 }}>Highlight Cards</h4>
                <button
                  type="button"
                  className="adm-btn adm-btn--ghost"
                  onClick={() =>
                    setField("tiers", [
                      ...((form.tiers as unknown[]) || []),
                      { kicker: "", title: "", price: "", items: [""], time: "", main: false },
                    ])
                  }
                >
                  + Add Card
                </button>
              </div>
              {((form.tiers as {
                kicker: string;
                title: string;
                price: string;
                items: string[];
                time: string;
                main?: boolean;
              }[]) || []).map((tier, idx) => (
                <div key={idx} className="adm-item" style={{ marginBottom: 14 }}>
                  <div className="adm-row" style={{ justifyContent: "space-between" }}>
                    <strong>Card #{idx + 1}</strong>
                    <div className="adm-row">
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13 }}>
                        <input
                          type="checkbox"
                          checked={Boolean(tier.main)}
                          onChange={(e) => {
                            const next = [...form.tiers];
                            next[idx] = { ...next[idx], main: e.target.checked };
                            setField("tiers", next);
                          }}
                        />
                        Featured Dark Card
                      </label>
                      <button
                        type="button"
                        className="adm-btn adm-btn--danger"
                        style={{ padding: "5px 10px", fontSize: 12 }}
                        onClick={() =>
                          setField(
                            "tiers",
                            form.tiers.filter((_: unknown, i: number) => i !== idx)
                          )
                        }
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <div className="adm-grid3">
                    {renderInput("Kicker", tier.kicker, (v) => {
                      const next = [...form.tiers];
                      next[idx] = { ...next[idx], kicker: v };
                      setField("tiers", next);
                    })}
                    {renderInput("Card Title", tier.title, (v) => {
                      const next = [...form.tiers];
                      next[idx] = { ...next[idx], title: v };
                      setField("tiers", next);
                    })}
                    {renderInput("Subtitle / Scope Line", tier.price, (v) => {
                      const next = [...form.tiers];
                      next[idx] = { ...next[idx], price: v };
                      setField("tiers", next);
                    })}
                  </div>
                  {renderInput("Bottom Caption", tier.time, (v) => {
                    const next = [...form.tiers];
                    next[idx] = { ...next[idx], time: v };
                    setField("tiers", next);
                  })}
                  <div className="adm-field">
                    <label>Bullet Points</label>
                    {(tier.items || []).map((bullet, bIdx) => (
                      <div key={bIdx} className="adm-row" style={{ marginBottom: 6 }}>
                        <input
                          dir={textDir}
                          style={{ flex: 1 }}
                          value={bullet}
                          onChange={(e) => {
                            const next = [...form.tiers];
                            const items = [...(next[idx].items || [])];
                            items[bIdx] = e.target.value;
                            next[idx] = { ...next[idx], items };
                            setField("tiers", next);
                          }}
                        />
                        <button
                          type="button"
                          className="adm-btn adm-btn--danger"
                          style={{ padding: "8px 12px" }}
                          onClick={() => {
                            const next = [...form.tiers];
                            next[idx] = {
                              ...next[idx],
                              items: next[idx].items.filter((_: string, i: number) => i !== bIdx),
                            };
                            setField("tiers", next);
                          }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="adm-btn adm-btn--ghost"
                      style={{ justifySelf: "start", marginTop: 4 }}
                      onClick={() => {
                        const next = [...form.tiers];
                        next[idx] = { ...next[idx], items: [...(next[idx].items || []), ""] };
                        setField("tiers", next);
                      }}
                    >
                      + Add Bullet
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ---------------- CLIENTS / QUOTES ---------------- */}
        {sectionKey === "clients" && (
          <div className="adm-subcard">
            <div className="adm-row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
              <h4 style={{ margin: 0 }}>Client / Partner Statements</h4>
              <button
                type="button"
                className="adm-btn adm-btn--ghost"
                onClick={() =>
                  setField("quotes", [
                    ...((form.quotes as unknown[]) || []),
                    { text: "", author: "", role: "" },
                  ])
                }
              >
                + Add Quote
              </button>
            </div>
            {((form.quotes as { text: string; author: string; role: string }[]) || []).map(
              (q, idx) => (
                <div key={idx} className="adm-item" style={{ marginBottom: 12 }}>
                  <div className="adm-row" style={{ justifyContent: "space-between" }}>
                    <strong>Statement #{idx + 1}</strong>
                    <button
                      type="button"
                      className="adm-btn adm-btn--danger"
                      style={{ padding: "5px 10px", fontSize: 12 }}
                      onClick={() =>
                        setField(
                          "quotes",
                          form.quotes.filter((_: unknown, i: number) => i !== idx)
                        )
                      }
                    >
                      Remove
                    </button>
                  </div>
                  {renderInput(
                    "Quote Text",
                    q.text,
                    (v) => {
                      const next = [...form.quotes];
                      next[idx] = { ...next[idx], text: v };
                      setField("quotes", next);
                    },
                    { multiline: true }
                  )}
                  <div className="adm-grid">
                    {renderInput("Author / Title", q.author, (v) => {
                      const next = [...form.quotes];
                      next[idx] = { ...next[idx], author: v };
                      setField("quotes", next);
                    })}
                    {renderInput("Subtitle / Tag", q.role, (v) => {
                      const next = [...form.quotes];
                      next[idx] = { ...next[idx], role: v };
                      setField("quotes", next);
                    })}
                  </div>
                </div>
              )
            )}
          </div>
        )}

        {/* ---------------- CONTACT COPY & FORM ---------------- */}
        {sectionKey === "contact_copy" && (
          <>
            {renderInput("Eyebrow", form.eyebrow, (v) => setField("eyebrow", v))}
            <div className="adm-grid">
              {renderInput("Heading Line 1", form.headingLine1, (v) => setField("headingLine1", v))}
              {renderInput("Heading Highlighted", form.headingEm, (v) => setField("headingEm", v))}
            </div>
            {renderInput("Intro Paragraph", form.intro, (v) => setField("intro", v), {
              multiline: true,
            })}

            <div className="adm-subcard">
              <h4>Form Field Labels</h4>
              <div className="adm-grid">
                {renderInput("Full Name Label", form.form?.fullName, (v) =>
                  setNested("form", "fullName", v)
                )}
                {renderInput("Phone Label", form.form?.phone, (v) =>
                  setNested("form", "phone", v)
                )}
                {renderInput("Email Label", form.form?.email, (v) =>
                  setNested("form", "email", v)
                )}
                {renderInput("Requested Service Label", form.form?.requestedService, (v) =>
                  setNested("form", "requestedService", v)
                )}
                {renderInput("Scope Chips Legend", form.form?.scopeLegend, (v) =>
                  setNested("form", "scopeLegend", v)
                )}
                {renderInput("Project Details Label", form.form?.detailsLabel, (v) =>
                  setNested("form", "detailsLabel", v)
                )}
                {renderInput("Submit Button Label", form.form?.submit, (v) =>
                  setNested("form", "submit", v)
                )}
                {renderInput("Form Footer Note", form.form?.footNote, (v) =>
                  setNested("form", "footNote", v)
                )}
              </div>
              {renderInput("Details Placeholder", form.form?.detailsPlaceholder, (v) =>
                setNested("form", "detailsPlaceholder", v)
              )}
              {renderInput(
                "Thank-You Confirmation Message",
                form.form?.doneMessage,
                (v) => setNested("form", "doneMessage", v),
                { multiline: true }
              )}

              <div className="adm-field" style={{ marginTop: 14 }}>
                <label>Service Dropdown Options</label>
                {((form.form?.serviceOptions as string[]) || []).map((opt, idx) => (
                  <div key={idx} className="adm-row" style={{ marginBottom: 6 }}>
                    <input
                      dir={textDir}
                      style={{ flex: 1 }}
                      value={opt}
                      onChange={(e) => {
                        const next = [...(form.form?.serviceOptions || [])];
                        next[idx] = e.target.value;
                        setNested("form", "serviceOptions", next);
                      }}
                    />
                    <button
                      type="button"
                      className="adm-btn adm-btn--danger"
                      style={{ padding: "8px 12px" }}
                      onClick={() =>
                        setNested(
                          "form",
                          "serviceOptions",
                          form.form.serviceOptions.filter((_: string, i: number) => i !== idx)
                        )
                      }
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="adm-btn adm-btn--ghost"
                  style={{ justifySelf: "start" }}
                  onClick={() =>
                    setNested("form", "serviceOptions", [...(form.form?.serviceOptions || []), ""])
                  }
                >
                  + Add Service Option
                </button>
              </div>

              <div className="adm-field" style={{ marginTop: 14 }}>
                <label>Project Scope Checkboxes</label>
                {((form.form?.scopeOptions as { value: string; label: string }[]) || []).map(
                  (sc, idx) => (
                    <div key={idx} className="adm-row" style={{ marginBottom: 6 }}>
                      <input
                        dir="ltr"
                        placeholder="key (e.g. finishing)"
                        style={{ width: 170 }}
                        value={sc.value}
                        onChange={(e) => {
                          const next = [...form.form.scopeOptions];
                          next[idx] = { ...next[idx], value: e.target.value };
                          setNested("form", "scopeOptions", next);
                        }}
                      />
                      <input
                        dir={textDir}
                        placeholder="Display Label"
                        style={{ flex: 1 }}
                        value={sc.label}
                        onChange={(e) => {
                          const next = [...form.form.scopeOptions];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setNested("form", "scopeOptions", next);
                        }}
                      />
                      <button
                        type="button"
                        className="adm-btn adm-btn--danger"
                        style={{ padding: "8px 12px" }}
                        onClick={() =>
                          setNested(
                            "form",
                            "scopeOptions",
                            form.form.scopeOptions.filter((_: unknown, i: number) => i !== idx)
                          )
                        }
                      >
                        ×
                      </button>
                    </div>
                  )
                )}
                <button
                  type="button"
                  className="adm-btn adm-btn--ghost"
                  style={{ justifySelf: "start" }}
                  onClick={() =>
                    setNested("form", "scopeOptions", [
                      ...(form.form?.scopeOptions || []),
                      { value: "", label: "" },
                    ])
                  }
                >
                  + Add Scope Chip
                </button>
              </div>
            </div>
          </>
        )}

        {/* ---------------- NAVIGATION & LOADER ---------------- */}
        {sectionKey === "nav" && (
          <>
            <div className="adm-grid">
              {renderInput("Loader Tagline", form.loaderText, (v) => setField("loaderText", v))}
              {renderInput("Brand Subtitle", form.sub, (v) => setField("sub", v))}
              {renderInput("CTA Button Label", form.cta, (v) => setField("cta", v))}
              {renderInput("Language Button Label", form.langLabel, (v) => setField("langLabel", v))}
            </div>
            <div className="adm-subcard">
              <div className="adm-row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
                <h4 style={{ margin: 0 }}>Header Navigation Links</h4>
                <button
                  type="button"
                  className="adm-btn adm-btn--ghost"
                  onClick={() =>
                    setField("links", [...((form.links as unknown[]) || []), { href: "#", label: "" }])
                  }
                >
                  + Add Link
                </button>
              </div>
              {((form.links as { href: string; label: string }[]) || []).map((lnk, idx) => (
                <div key={idx} className="adm-row" style={{ marginBottom: 8 }}>
                  <input
                    dir="ltr"
                    placeholder="#section"
                    style={{ width: 170 }}
                    value={lnk.href}
                    onChange={(e) => {
                      const next = [...form.links];
                      next[idx] = { ...next[idx], href: e.target.value };
                      setField("links", next);
                    }}
                  />
                  <input
                    dir={textDir}
                    placeholder="Link Label"
                    style={{ flex: 1 }}
                    value={lnk.label}
                    onChange={(e) => {
                      const next = [...form.links];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setField("links", next);
                    }}
                  />
                  <button
                    type="button"
                    className="adm-btn adm-btn--danger"
                    style={{ padding: "8px 12px" }}
                    onClick={() =>
                      setField(
                        "links",
                        form.links.filter((_: unknown, i: number) => i !== idx)
                      )
                    }
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ---------------- FOOTER ---------------- */}
        {sectionKey === "footer" && (
          <>
            <div className="adm-grid">
              {renderInput("Footer Tagline", form.tagline, (v) => setField("tagline", v))}
              {renderInput("Copyright Text", form.copyright, (v) => setField("copyright", v))}
            </div>
            <div className="adm-subcard">
              <div className="adm-row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
                <h4 style={{ margin: 0 }}>Footer Navigation Links</h4>
                <button
                  type="button"
                  className="adm-btn adm-btn--ghost"
                  onClick={() =>
                    setField("links", [...((form.links as unknown[]) || []), { href: "#", label: "" }])
                  }
                >
                  + Add Link
                </button>
              </div>
              {((form.links as { href: string; label: string; lang?: string }[]) || []).map(
                (lnk, idx) => (
                  <div key={idx} className="adm-row" style={{ marginBottom: 8 }}>
                    <input
                      dir="ltr"
                      placeholder="#section or /ar"
                      style={{ width: 170 }}
                      value={lnk.href}
                      onChange={(e) => {
                        const next = [...form.links];
                        next[idx] = { ...next[idx], href: e.target.value };
                        setField("links", next);
                      }}
                    />
                    <input
                      dir={textDir}
                      placeholder="Link Label"
                      style={{ flex: 1 }}
                      value={lnk.label}
                      onChange={(e) => {
                        const next = [...form.links];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setField("links", next);
                      }}
                    />
                    <button
                      type="button"
                      className="adm-btn adm-btn--danger"
                      style={{ padding: "8px 12px" }}
                      onClick={() =>
                        setField(
                          "links",
                          form.links.filter((_: unknown, i: number) => i !== idx)
                        )
                      }
                    >
                      ×
                    </button>
                  </div>
                )
              )}
            </div>
          </>
        )}

        {/* ---------------- SEO META ---------------- */}
        {sectionKey === "meta" && (
          <>
            {renderInput("Browser Tab Title (<title>)", form.title, (v) => setField("title", v))}
            {renderInput("Meta Description", form.description, (v) => setField("description", v), {
              multiline: true,
            })}
            {renderInput("OpenGraph Social Title", form.ogTitle, (v) => setField("ogTitle", v))}
            {renderInput(
              "OpenGraph Social Description",
              form.ogDescription,
              (v) => setField("ogDescription", v),
              { multiline: true }
            )}
          </>
        )}

        <div style={{ marginTop: 18 }}>
          <button className="adm-btn adm-btn--gold" onClick={handleSave} disabled={busy}>
            {busy ? "Saving…" : "Save Section to MySQL"}
          </button>
        </div>
      </div>

      {toast && (
        <div className={`adm-toast${toast.err ? " adm-toast--err" : ""}`}>{toast.msg}</div>
      )}
    </>
  );
}
