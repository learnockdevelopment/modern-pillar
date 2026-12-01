"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { PaginatedResult, ProjectRecord } from "@/lib/cms";
import type { RoomNote } from "@/content/siteContent";
import { useAdminToast } from "./adminClient";
import { MediaPickerField } from "./MediaPickerField";
import { AdminPagination, useServerTableNav } from "./AdminPagination";

type DraftProject = Omit<ProjectRecord, "id"> & { id?: number };

const EMPTY_PROJECT: DraftProject = {
  slug: "",
  sortOrder: 1,
  isPublished: true,
  days: 60,
  focus: 50,
  beforeImageUrl: "/media/rooms/living-before.webp",
  afterImageUrl: "/media/rooms/living-after.webp",
  titleEn: "",
  titleAr: "",
  whereEn: "",
  whereAr: "",
  beforeAltEn: "",
  beforeAltAr: "",
  afterAltEn: "",
  afterAltAr: "",
  notesEn: [],
  notesAr: [],
};

const EMPTY_NOTE: RoomNote = { type: "after", x: ".5", y: ".5", text: "" };

export function ProjectsManager({
  paginated,
  initialQuery,
  initialStatus,
}: {
  paginated: PaginatedResult<ProjectRecord>;
  initialQuery: string;
  initialStatus: "all" | "published" | "draft";
}) {
  const router = useRouter();
  const { updateParams } = useServerTableNav();
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [draft, setDraft] = useState<DraftProject | null>(null);
  const [busy, setBusy] = useState(false);
  const { toast, notify } = useAdminToast();

  useEffect(() => {
    setSearchInput(initialQuery);
  }, [initialQuery]);

  function startEdit(p: DraftProject) {
    setDraft(structuredClone(p));
  }

  function updateNote(
    lang: "notesEn" | "notesAr",
    index: number,
    patch: Partial<RoomNote>
  ) {
    if (!draft) return;
    const next = [...draft[lang]];
    next[index] = { ...next[index], ...patch };
    setDraft({ ...draft, [lang]: next });
  }

  function addNote(lang: "notesEn" | "notesAr") {
    if (!draft) return;
    setDraft({ ...draft, [lang]: [...draft[lang], { ...EMPTY_NOTE }] });
  }

  function removeNote(lang: "notesEn" | "notesAr", index: number) {
    if (!draft) return;
    setDraft({ ...draft, [lang]: draft[lang].filter((_, i) => i !== index) });
  }

  async function handleSave() {
    if (!draft) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/projects", {
        method: draft.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        notify(json.error || "Failed to save project", true);
        return;
      }
      setDraft(null);
      notify("Project saved to MySQL");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Delete this project permanently?")) return;
    const res = await fetch(`/api/admin/projects?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      if (draft?.id === id) setDraft(null);
      notify("Project deleted");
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
        <h2>Projects ({paginated.total})</h2>
        <button
          className="adm-btn adm-btn--gold"
          onClick={() => startEdit({ ...EMPTY_PROJECT, sortOrder: paginated.total + 1 })}
        >
          + Add Project
        </button>
      </div>

      {draft && (
        <div className="adm-card">
          <h3>{draft.id ? `Edit Project #${draft.id}` : "New Project"}</h3>
          <div className="adm-grid3">
            <div className="adm-field">
              <label>Slug</label>
              <input
                value={draft.slug}
                onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                placeholder="madinaty"
              />
            </div>
            <div className="adm-field">
              <label>Sort Order</label>
              <input
                type="number"
                value={draft.sortOrder}
                onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) })}
              />
            </div>
            <div className="adm-field">
              <label>Site Days</label>
              <input
                type="number"
                value={draft.days}
                onChange={(e) => setDraft({ ...draft, days: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="adm-grid">
            <div className="adm-field">
              <label>Title (English)</label>
              <input
                value={draft.titleEn}
                onChange={(e) => setDraft({ ...draft, titleEn: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Title (Arabic)</label>
              <input
                dir="rtl"
                value={draft.titleAr}
                onChange={(e) => setDraft({ ...draft, titleAr: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Subtitle / Scope (English)</label>
              <input
                value={draft.whereEn}
                onChange={(e) => setDraft({ ...draft, whereEn: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Subtitle / Scope (Arabic)</label>
              <input
                dir="rtl"
                value={draft.whereAr}
                onChange={(e) => setDraft({ ...draft, whereAr: e.target.value })}
              />
            </div>
          </div>

          <div className="adm-grid">
            {(
              [
                ["beforeImageUrl", "Before Photo"],
                ["afterImageUrl", "After Photo"],
              ] as const
            ).map(([field, label]) => (
              <MediaPickerField
                key={field}
                label={label}
                value={draft[field]}
                folder="projects"
                onChange={(url) => setDraft((prev) => (prev ? { ...prev, [field]: url } : prev))}
                onNotify={notify}
              />
            ))}
          </div>

          <div className="adm-grid">
            <div className="adm-field">
              <label>Before Image Alt Text (EN)</label>
              <input
                value={draft.beforeAltEn}
                onChange={(e) => setDraft({ ...draft, beforeAltEn: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Before Image Alt Text (AR)</label>
              <input
                dir="rtl"
                value={draft.beforeAltAr}
                onChange={(e) => setDraft({ ...draft, beforeAltAr: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>After Image Alt Text (EN)</label>
              <input
                value={draft.afterAltEn}
                onChange={(e) => setDraft({ ...draft, afterAltEn: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>After Image Alt Text (AR)</label>
              <input
                dir="rtl"
                value={draft.afterAltAr}
                onChange={(e) => setDraft({ ...draft, afterAltAr: e.target.value })}
              />
            </div>
          </div>

          <div className="adm-subcard">
            <div className="adm-row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
              <h4 style={{ margin: 0 }}>Photo Callout Notes — English ({draft.notesEn.length})</h4>
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => addNote("notesEn")}>
                + Add EN Note
              </button>
            </div>
            {draft.notesEn.map((note, idx) => (
              <div key={idx} className="adm-note-row">
                <select
                  value={note.type}
                  onChange={(e) =>
                    updateNote("notesEn", idx, { type: e.target.value as "before" | "after" })
                  }
                >
                  <option value="before">Before</option>
                  <option value="after">After</option>
                </select>
                <input
                  placeholder="X (0–1)"
                  value={note.x}
                  onChange={(e) => updateNote("notesEn", idx, { x: e.target.value })}
                />
                <input
                  placeholder="Y (0–1)"
                  value={note.y}
                  onChange={(e) => updateNote("notesEn", idx, { y: e.target.value })}
                />
                <input
                  placeholder="Callout text"
                  value={note.text}
                  onChange={(e) => updateNote("notesEn", idx, { text: e.target.value })}
                />
                <button
                  type="button"
                  className="adm-btn adm-btn--danger"
                  style={{ padding: "8px 12px" }}
                  onClick={() => removeNote("notesEn", idx)}
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="adm-subcard">
            <div className="adm-row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
              <h4 style={{ margin: 0 }}>Photo Callout Notes — Arabic ({draft.notesAr.length})</h4>
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => addNote("notesAr")}>
                + Add AR Note
              </button>
            </div>
            {draft.notesAr.map((note, idx) => (
              <div key={idx} className="adm-note-row">
                <select
                  value={note.type}
                  onChange={(e) =>
                    updateNote("notesAr", idx, { type: e.target.value as "before" | "after" })
                  }
                >
                  <option value="before">قبل (Before)</option>
                  <option value="after">بعد (After)</option>
                </select>
                <input
                  placeholder="X (0–1)"
                  value={note.x}
                  onChange={(e) => updateNote("notesAr", idx, { x: e.target.value })}
                />
                <input
                  placeholder="Y (0–1)"
                  value={note.y}
                  onChange={(e) => updateNote("notesAr", idx, { y: e.target.value })}
                />
                <input
                  dir="rtl"
                  placeholder="نص الملاحظة بالعربية"
                  value={note.text}
                  onChange={(e) => updateNote("notesAr", idx, { text: e.target.value })}
                />
                <button
                  type="button"
                  className="adm-btn adm-btn--danger"
                  style={{ padding: "8px 12px" }}
                  onClick={() => removeNote("notesAr", idx)}
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="adm-row" style={{ marginTop: 14 }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 14 }}>
              <input
                type="checkbox"
                checked={draft.isPublished}
                onChange={(e) => setDraft({ ...draft, isPublished: e.target.checked })}
              />
              Published on live site
            </label>
            <button className="adm-btn adm-btn--gold" onClick={handleSave} disabled={busy}>
              {busy ? "Saving…" : "Save Project"}
            </button>
            <button className="adm-btn adm-btn--ghost" onClick={() => setDraft(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="adm-card">
        <div className="adm-filterbar">
          <form className="adm-filterbar__form" onSubmit={handleSearch}>
            <input
              type="search"
              placeholder="Search title, slug, or location…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <select
              value={initialStatus}
              onChange={(e) => updateParams({ status: e.target.value })}
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
            <button type="submit" className="adm-btn adm-btn--ghost">
              Search
            </button>
            {(initialQuery || initialStatus !== "all") && (
              <button
                type="button"
                className="adm-btn adm-btn--ghost"
                onClick={() => {
                  setSearchInput("");
                  updateParams({ q: null, status: null });
                }}
              >
                Reset
              </button>
            )}
          </form>
        </div>

        {paginated.items.length === 0 ? (
          <p style={{ color: "#555b61", margin: 0 }}>No projects match the current filter.</p>
        ) : (
          <table className="adm-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Preview</th>
                <th>Title (EN / AR)</th>
                <th>Days</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.items.map((p) => (
                <tr key={p.id}>
                  <td>{p.sortOrder}</td>
                  <td>
                    <div className="adm-row">
                      <img className="adm-thumb" src={p.beforeImageUrl} alt="" />
                      <img className="adm-thumb" src={p.afterImageUrl} alt="" />
                    </div>
                  </td>
                  <td>
                    <strong>{p.titleEn}</strong>
                    <div dir="rtl" style={{ color: "#555b61", fontSize: 13 }}>
                      {p.titleAr}
                    </div>
                  </td>
                  <td>{p.days}d</td>
                  <td>
                    <span
                      className={`adm-status ${p.isPublished ? "adm-status--contacted" : "adm-status--archived"}`}
                    >
                      {p.isPublished ? "Published" : "Draft"}
                    </span>
                  </td>
                  <td>
                    <div className="adm-row">
                      <button className="adm-btn adm-btn--ghost" onClick={() => startEdit(p)}>
                        Edit
                      </button>
                      <button className="adm-btn adm-btn--danger" onClick={() => handleDelete(p.id)}>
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
