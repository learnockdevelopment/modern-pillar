"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { MediaAssetRecord, PaginatedResult } from "@/lib/cms";
import { formatBytes, uploadFontViaApi, uploadImageViaApi, useAdminToast } from "./adminClient";
import { AdminPagination, useServerTableNav } from "./AdminPagination";

const FOLDERS = ["all", "branding", "projects", "studio", "materials", "fonts", "general"] as const;
type UploadFolder = "branding" | "projects" | "studio" | "materials" | "fonts" | "general";

export function MediaLibraryManager({
  paginated,
  folderCounts,
  allCount,
  initialFolder,
  initialQuery,
}: {
  paginated: PaginatedResult<MediaAssetRecord>;
  folderCounts: Record<string, number>;
  allCount: number;
  initialFolder: string;
  initialQuery: string;
}) {
  const router = useRouter();
  const { updateParams } = useServerTableNav();
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [uploadFolder, setUploadFolder] = useState<UploadFolder>("projects");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<MediaAssetRecord | null>(null);
  const { toast, notify } = useAdminToast();

  useEffect(() => {
    setSearchInput(initialQuery);
  }, [initialQuery]);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setBusy(true);
    let uploadedCount = 0;
    let reusedCount = 0;
    let firstError: string | null = null;

    try {
      for (const file of Array.from(fileList)) {
        const res =
          uploadFolder === "fonts"
            ? await uploadFontViaApi(file)
            : await uploadImageViaApi(file, uploadFolder);
        if (res.error) {
          if (!firstError) firstError = res.error;
        } else if (res.reused) {
          reusedCount++;
        } else {
          uploadedCount++;
        }
      }
      router.refresh();
      if (firstError) {
        notify(firstError, true);
      } else if (reusedCount > 0 && uploadedCount === 0) {
        notify(`Skipped duplicate upload — reused ${reusedCount} existing item(s)`);
      } else if (reusedCount > 0) {
        notify(`Uploaded ${uploadedCount} new, reused ${reusedCount} existing duplicate(s)`);
      } else {
        notify(`Uploaded ${uploadedCount} image(s) to Cloudflare R2`);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit() {
    if (!editing) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/media", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editing.id,
          originalName: editing.originalName,
          altText: editing.altText,
          folder: editing.folder,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        notify(json.error || "Failed to update media item", true);
        return;
      }
      setEditing(null);
      notify("Media metadata updated");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(asset: MediaAssetRecord) {
    if (
      !confirm(
        `Delete "${asset.originalName}" from the Media Library?${asset.r2Key ? " This will also remove the file from Cloudflare R2." : ""}`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/media?id=${asset.id}`, { method: "DELETE" });
    if (res.ok) {
      if (editing?.id === asset.id) setEditing(null);
      notify("Media item deleted");
      router.refresh();
    }
  }

  async function copyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      notify("URL copied to clipboard");
    } catch {
      notify("Could not copy URL", true);
    }
  }

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    updateParams({ q: searchInput.trim() || null });
  }

  return (
    <>
      <div className="adm-top">
        <h2>Media Library ({allCount})</h2>
        <div className="adm-row">
          <select
            value={uploadFolder}
            onChange={(e) => setUploadFolder(e.target.value as UploadFolder)}
            style={{
              padding: "9px 12px",
              borderRadius: 999,
              border: "1px solid rgba(42,46,50,.2)",
              background: "#fff",
              fontSize: 13.5,
            }}
          >
            <option value="projects">Folder: Projects</option>
            <option value="branding">Folder: Branding</option>
            <option value="studio">Folder: Studio</option>
            <option value="materials">Folder: Materials</option>
            <option value="fonts">Folder: Fonts</option>
            <option value="general">Folder: General</option>
          </select>
          <label className="adm-btn adm-btn--gold" style={{ cursor: "pointer" }}>
            {busy ? "Uploading…" : uploadFolder === "fonts" ? "+ Upload Fonts" : "+ Upload Images"}
            <input
              type="file"
              accept={
                uploadFolder === "fonts"
                  ? ".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
                  : "image/png,image/jpeg,image/webp"
              }
              multiple
              style={{ display: "none" }}
              disabled={busy}
              onChange={(e) => {
                handleFiles(e.target.files);
                e.currentTarget.value = "";
              }}
            />
          </label>
        </div>
      </div>

      <div className="adm-card">
        <div className="adm-tabs">
          {FOLDERS.map((f) => (
            <button
              key={f}
              type="button"
              className={initialFolder === f ? "on" : ""}
              onClick={() => updateParams({ folder: f })}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)} (
              {f === "all" ? allCount : folderCounts[f] || 0})
            </button>
          ))}
        </div>

        <div className="adm-filterbar">
          <form className="adm-filterbar__form" onSubmit={handleSearch}>
            <input
              type="search"
              placeholder="Search by filename, alt text, or URL…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <button type="submit" className="adm-btn adm-btn--ghost">
              Search
            </button>
            {(initialQuery || initialFolder !== "all") && (
              <button
                type="button"
                className="adm-btn adm-btn--ghost"
                onClick={() => {
                  setSearchInput("");
                  updateParams({ q: null, folder: null });
                }}
              >
                Reset
              </button>
            )}
          </form>
        </div>

        <p style={{ margin: "0 0 16px", fontSize: 13, color: "#555b61" }}>
          Duplicate protection active (SHA-256): uploading an image that already exists automatically reuses the stored R2 asset instead of creating duplicates.
        </p>

        {editing && (
          <div className="adm-subcard" style={{ marginTop: 0, marginBottom: 18 }}>
            <h4>Edit Media Item #{editing.id}</h4>
            <div className="adm-grid3">
              <div className="adm-field">
                <label>Display Name</label>
                <input
                  value={editing.originalName}
                  onChange={(e) => setEditing({ ...editing, originalName: e.target.value })}
                />
              </div>
              <div className="adm-field">
                <label>Folder</label>
                <select
                  value={editing.folder}
                  onChange={(e) => setEditing({ ...editing, folder: e.target.value })}
                >
                  <option value="projects">projects</option>
                  <option value="branding">branding</option>
                  <option value="studio">studio</option>
                  <option value="materials">materials</option>
                  <option value="fonts">fonts</option>
                  <option value="general">general</option>
                </select>
              </div>
              <div className="adm-field">
                <label>Alt Text / Note</label>
                <input
                  value={editing.altText}
                  onChange={(e) => setEditing({ ...editing, altText: e.target.value })}
                />
              </div>
            </div>
            <div className="adm-row">
              <button className="adm-btn adm-btn--gold" onClick={handleSaveEdit} disabled={busy}>
                Save Details
              </button>
              <button className="adm-btn adm-btn--ghost" onClick={() => setEditing(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {paginated.items.length === 0 ? (
          <p style={{ color: "#555b61", margin: 0 }}>No media items match this filter.</p>
        ) : (
          <div className="adm-media-grid adm-media-grid--full">
            {paginated.items.map((asset) => {
              const isFont = asset.mimeType.startsWith("font/") || asset.folder === "fonts";
              const ext = asset.originalName.split(".").pop()?.toUpperCase() || "FONT";
              return (
              <div key={asset.id} className="adm-media-card">
                {isFont ? (
                  <div className="adm-media-tile__img adm-media-tile__font">
                    <span>Aa</span>
                    <small>{ext}</small>
                  </div>
                ) : (
                  <div className="adm-media-tile__img">
                    <img src={asset.url} alt={asset.altText || asset.originalName} />
                  </div>
                )}
                <div className="adm-media-card__body">
                  <strong title={asset.originalName}>{asset.originalName}</strong>
                  <span className="adm-media-card__sub">
                    {asset.folder} · {formatBytes(asset.sizeBytes)}
                  </span>
                  <div className="adm-row" style={{ marginTop: 8 }}>
                    <button
                      type="button"
                      className="adm-btn adm-btn--ghost"
                      style={{ padding: "6px 10px", fontSize: 12 }}
                      onClick={() => copyUrl(asset.url)}
                    >
                      Copy URL
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn--ghost"
                      style={{ padding: "6px 10px", fontSize: 12 }}
                      onClick={() => setEditing(asset)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn--danger"
                      style={{ padding: "6px 10px", fontSize: 12 }}
                      onClick={() => handleDelete(asset)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        )}

        <AdminPagination
          total={paginated.total}
          page={paginated.page}
          pageSize={paginated.pageSize}
          totalPages={paginated.totalPages}
          pageSizeOptions={[12, 24, 48]}
        />
      </div>

      {toast && (
        <div className={`adm-toast${toast.err ? " adm-toast--err" : ""}`}>{toast.msg}</div>
      )}
    </>
  );
}
