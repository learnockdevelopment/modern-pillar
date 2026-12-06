"use client";

import { useCallback, useEffect, useState } from "react";
import type { MediaAssetRecord } from "@/lib/cms";
import { formatBytes, uploadImageViaApi } from "./adminClient";
import { AdminPagination } from "./AdminPagination";
import { InfoTip } from "./InfoTip";

const FOLDERS = ["all", "branding", "projects", "studio", "materials", "general"] as const;

interface Props {
  label: string;
  hint?: string;
  value: string;
  folder: "branding" | "projects" | "studio" | "materials" | "general";
  onChange: (url: string) => void;
  onNotify?: (msg: string, err?: boolean) => void;
}

export function MediaPickerField({ label, hint, value, folder, onChange, onNotify }: Props) {
  const [open, setOpen] = useState(false);
  const [assets, setAssets] = useState<MediaAssetRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [filterFolder, setFilterFolder] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const loadAssets = useCallback(async (fld: string, q: string, pg: number, ps: number) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ kind: "image" });
      if (fld !== "all") params.set("folder", fld);
      if (q.trim()) params.set("q", q.trim());
      params.set("page", String(pg));
      params.set("pageSize", String(ps));
      const res = await fetch(`/api/admin/media?${params.toString()}`, { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as {
        assets?: MediaAssetRecord[];
        pagination?: { total: number; page: number; pageSize: number; totalPages: number };
      };
      setAssets(json.assets || []);
      if (json.pagination) {
        setTotal(json.pagination.total);
        setTotalPages(json.pagination.totalPages);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    loadAssets(filterFolder, query, page, pageSize);
  }, [open, filterFolder, query, page, pageSize, loadAssets]);

  async function handleDirectUpload(file: File) {
    setUploading(true);
    try {
      const res = await uploadImageViaApi(file, folder);
      if (res.error || !res.url) {
        onNotify?.(res.error || "Upload failed", true);
        return;
      }
      onChange(res.url);
      onNotify?.(
        res.reused
          ? "Reused identical image already in Media Library"
          : "Uploaded to Cloudflare R2 & saved to Media Library"
      );
      if (open) {
        setPage(1);
        loadAssets(filterFolder, query, 1, pageSize);
      }
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="adm-field">
      <label>
        <span>{label}</span>
        {hint && <InfoTip text={hint} label={label} />}
      </label>
      <div className="adm-imgrow">
        <img className="adm-thumb" src={value || "/media/logo-mark.png"} alt="" />
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="/media/... or https://..." />
      </div>
      <div className="adm-row" style={{ marginTop: 4 }}>
        <button
          type="button"
          className="adm-btn adm-btn--ghost"
          style={{ padding: "7px 12px", fontSize: 12.5 }}
          onClick={() => setOpen(true)}
        >
          Choose from Media Library
        </button>
        <label
          className="adm-btn adm-btn--gold"
          style={{ padding: "7px 12px", fontSize: 12.5, cursor: "pointer" }}
        >
          {uploading ? "Uploading…" : "Upload New"}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            style={{ display: "none" }}
            disabled={uploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleDirectUpload(file);
              e.currentTarget.value = "";
            }}
          />
        </label>
      </div>

      {open && (
        <div className="adm-modal-backdrop" onClick={() => setOpen(false)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal__head">
              <div>
                <h3 style={{ margin: 0 }}>Select Media — {label}</h3>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: "#555b61" }}>
                  Pick any previously uploaded item to reuse without re-uploading, or upload a new file.
                </p>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn--ghost"
                onClick={() => setOpen(false)}
              >
                Close ×
              </button>
            </div>

            <div className="adm-modal__bar">
              <div className="adm-tabs" style={{ marginBottom: 0 }}>
                {FOLDERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    className={filterFolder === f ? "on" : ""}
                    onClick={() => {
                      setFilterFolder(f);
                      setPage(1);
                    }}
                  >
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>
              <div className="adm-row">
                <input
                  placeholder="Search filename…"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  style={{ width: 200, padding: "7px 10px", fontSize: 13 }}
                />
                <label className="adm-btn adm-btn--gold" style={{ padding: "8px 13px", fontSize: 12.5 }}>
                  {uploading ? "Uploading…" : "+ Upload New"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    style={{ display: "none" }}
                    disabled={uploading}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleDirectUpload(file);
                      e.currentTarget.value = "";
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="adm-modal__body">
              {loading ? (
                <p style={{ color: "#555b61" }}>Loading Media Library…</p>
              ) : assets.length === 0 ? (
                <p style={{ color: "#555b61" }}>No media items match this filter.</p>
              ) : (
                <div className="adm-media-grid">
                  {assets.map((asset) => {
                    const selected = asset.url === value;
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        className={`adm-media-tile${selected ? " on" : ""}`}
                        onClick={() => {
                          onChange(asset.url);
                          setOpen(false);
                          onNotify?.(`Selected "${asset.originalName}" from Media Library`);
                        }}
                      >
                        <div className="adm-media-tile__img">
                          <img src={asset.url} alt={asset.altText || asset.originalName} />
                        </div>
                        <div className="adm-media-tile__meta">
                          <strong>{asset.originalName}</strong>
                          <span>
                            {asset.folder} · {formatBytes(asset.sizeBytes)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
              <AdminPagination
                total={total}
                page={page}
                pageSize={pageSize}
                totalPages={totalPages}
                pageSizeOptions={[12, 24, 48]}
                onPageChange={(p) => setPage(p)}
                onPageSizeChange={(ps) => {
                  setPageSize(ps);
                  setPage(1);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
