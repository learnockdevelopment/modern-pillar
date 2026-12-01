"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { MediaAssetRecord } from "@/lib/cms";
import { formatBytes, uploadImageViaApi, useAdminToast } from "./adminClient";

const FOLDERS = ["all", "branding", "projects", "studio", "materials", "general"] as const;
type UploadFolder = "branding" | "projects" | "studio" | "materials" | "general";

export function MediaLibraryManager({ initialAssets }: { initialAssets: MediaAssetRecord[] }) {
  const router = useRouter();
  const [assets, setAssets] = useState<MediaAssetRecord[]>(initialAssets);
  const [filterFolder, setFilterFolder] = useState<string>("all");
  const [uploadFolder, setUploadFolder] = useState<UploadFolder>("projects");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<MediaAssetRecord | null>(null);
  const { toast, notify } = useAdminToast();

  const visible = assets.filter((a) => {
    if (filterFolder !== "all" && a.folder !== filterFolder) return false;
    if (query.trim()) {
      const needle = query.trim().toLowerCase();
      return (
        a.originalName.toLowerCase().includes(needle) ||
        a.altText.toLowerCase().includes(needle) ||
        a.url.toLowerCase().includes(needle)
      );
    }
    return true;
  });

  async function refreshList() {
    const res = await fetch("/api/admin/media", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { assets?: MediaAssetRecord[] };
      if (json.assets) setAssets(json.assets);
    }
  }

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setBusy(true);
    let uploadedCount = 0;
    let reusedCount = 0;
    let firstError: string | null = null;

    try {
      for (const file of Array.from(fileList)) {
        const res = await uploadImageViaApi(file, uploadFolder);
        if (res.error) {
          if (!firstError) firstError = res.error;
        } else if (res.reused) {
          reusedCount++;
        } else {
          uploadedCount++;
        }
      }
      await refreshList();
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
      const json = (await res.json()) as { assets?: MediaAssetRecord[]; error?: string };
      if (!res.ok) {
        notify(json.error || "Failed to update media item", true);
        return;
      }
      if (json.assets) setAssets(json.assets);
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
    const json = (await res.json()) as { assets?: MediaAssetRecord[] };
    if (res.ok && json.assets) {
      setAssets(json.assets);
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

  return (
    <>
      <div className="adm-top">
        <h2>Media Library ({assets.length})</h2>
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
            <option value="general">Folder: General</option>
          </select>
          <label className="adm-btn adm-btn--gold" style={{ cursor: "pointer" }}>
            {busy ? "Uploading…" : "+ Upload Images"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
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
        <div className="adm-row" style={{ justifyContent: "space-between", marginBottom: 14 }}>
          <div className="adm-tabs" style={{ marginBottom: 0 }}>
            {FOLDERS.map((f) => (
              <button
                key={f}
                type="button"
                className={filterFolder === f ? "on" : ""}
                onClick={() => setFilterFolder(f)}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)} (
                {f === "all" ? assets.length : assets.filter((a) => a.folder === f).length})
              </button>
            ))}
          </div>
          <input
            placeholder="Search by filename or alt…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              width: 240,
              padding: "8px 12px",
              borderRadius: 10,
              border: "1px solid rgba(42,46,50,.2)",
              background: "#fff",
              fontSize: 13.5,
            }}
          />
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

        {visible.length === 0 ? (
          <p style={{ color: "#555b61", margin: 0 }}>No media items match this filter.</p>
        ) : (
          <div className="adm-media-grid adm-media-grid--full">
            {visible.map((asset) => (
              <div key={asset.id} className="adm-media-card">
                <div className="adm-media-tile__img">
                  <img src={asset.url} alt={asset.altText || asset.originalName} />
                </div>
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
            ))}
          </div>
        )}
      </div>

      {toast && (
        <div className={`adm-toast${toast.err ? " adm-toast--err" : ""}`}>{toast.msg}</div>
      )}
    </>
  );
}
