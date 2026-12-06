"use client";

import { useCallback, useEffect, useId, useState } from "react";
import type { MediaAssetRecord } from "@/lib/cms";
import { inferFontFormat, resolveFontSrc } from "@/lib/fonts";
import { isSafeAssetUrl } from "@/lib/security";
import { formatBytes, uploadFontViaApi } from "./adminClient";
import { AdminPagination } from "./AdminPagination";
import { InfoTip } from "./InfoTip";

interface Props {
  label: string;
  hint?: string;
  previewText?: string;
  value: string;
  onChange: (url: string) => void;
  onNotify?: (msg: string, err?: boolean) => void;
}

export function FontPickerField({
  label,
  hint,
  previewText = "Modern touch, timeless feel — لمسة عصرية، إحساس خالد",
  value,
  onChange,
  onNotify,
}: Props) {
  const reactId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const previewFamily = `MPAdminPreview_${reactId}`;
  const [open, setOpen] = useState(false);
  const [assets, setAssets] = useState<MediaAssetRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const loadFonts = useCallback(async (q: string, pg: number, ps: number) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        folder: "fonts",
        kind: "font",
        page: String(pg),
        pageSize: String(ps),
      });
      if (q.trim()) params.set("q", q.trim());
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
    loadFonts(query, page, pageSize);
  }, [open, query, page, pageSize, loadFonts]);

  async function handleDirectUpload(file: File) {
    setUploading(true);
    try {
      const res = await uploadFontViaApi(file);
      if (res.error || !res.url) {
        onNotify?.(res.error || "Font upload failed", true);
        return;
      }
      onChange(res.url);
      onNotify?.(
        res.reused
          ? "Reused identical font already in Media Library"
          : "Font uploaded to Cloudflare R2 & saved to Media Library"
      );
      if (open) {
        setPage(1);
        loadFonts(query, 1, pageSize);
      }
    } finally {
      setUploading(false);
    }
  }

  const trimmed = value.trim();
  const safeSrc =
    trimmed && isSafeAssetUrl(trimmed) && !/["'\\()\r\n;]/.test(trimmed)
      ? resolveFontSrc(trimmed)
      : "";
  const fmt = safeSrc ? inferFontFormat(safeSrc) : null;
  const previewCss = safeSrc
    ? `@font-face{font-family:"${previewFamily}";src:url("${safeSrc}")${fmt ? ` format("${fmt}")` : ""};font-display:swap;}`
    : "";

  return (
    <div className="adm-field">
      <label>
        <span>{label}</span>
        {hint && <InfoTip text={hint} label={label} />}
      </label>

      {previewCss && <style dangerouslySetInnerHTML={{ __html: previewCss }} />}

      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Default site font (no file uploaded)"
      />

      {safeSrc && (
        <div className="adm-font-preview" style={{ fontFamily: `"${previewFamily}", sans-serif` }}>
          {previewText}
        </div>
      )}

      <div className="adm-row" style={{ marginTop: 4 }}>
        <button
          type="button"
          className="adm-btn adm-btn--ghost"
          style={{ padding: "7px 12px", fontSize: 12.5 }}
          onClick={() => setOpen(true)}
        >
          Choose from Font Library
        </button>
        <label
          className="adm-btn adm-btn--gold"
          style={{ padding: "7px 12px", fontSize: 12.5, cursor: "pointer" }}
        >
          {uploading ? "Uploading…" : "Upload Font"}
          <input
            type="file"
            accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
            style={{ display: "none" }}
            disabled={uploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleDirectUpload(file);
              e.currentTarget.value = "";
            }}
          />
        </label>
        {trimmed && (
          <button
            type="button"
            className="adm-btn adm-btn--danger"
            style={{ padding: "7px 12px", fontSize: 12.5 }}
            onClick={() => {
              onChange("");
              onNotify?.(`Cleared "${label}" — will use default site font`);
            }}
          >
            Reset to Default
          </button>
        )}
      </div>

      {open && (
        <div className="adm-modal-backdrop" onClick={() => setOpen(false)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal__head">
              <div>
                <h3 style={{ margin: 0 }}>Select Font — {label}</h3>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: "#555b61" }}>
                  Pick an uploaded font file (.ttf, .otf, .woff, .woff2) or upload a new one.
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
              <div className="adm-row" style={{ width: "100%", justifyContent: "space-between" }}>
                <input
                  placeholder="Search font filename…"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  style={{ width: 240, padding: "7px 10px", fontSize: 13 }}
                />
                <label className="adm-btn adm-btn--gold" style={{ padding: "8px 13px", fontSize: 12.5 }}>
                  {uploading ? "Uploading…" : "+ Upload Font"}
                  <input
                    type="file"
                    accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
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
                <p style={{ color: "#555b61" }}>Loading Font Library…</p>
              ) : assets.length === 0 ? (
                <p style={{ color: "#555b61" }}>
                  No fonts uploaded yet. Upload a .ttf, .otf, .woff, or .woff2 file above.
                </p>
              ) : (
                <div className="adm-media-grid">
                  {assets.map((asset) => {
                    const selected = asset.url === value;
                    const ext = asset.originalName.split(".").pop()?.toUpperCase() || "FONT";
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        className={`adm-media-tile${selected ? " on" : ""}`}
                        onClick={() => {
                          onChange(asset.url);
                          setOpen(false);
                          onNotify?.(`Selected "${asset.originalName}" for ${label}`);
                        }}
                      >
                        <div className="adm-media-tile__img adm-media-tile__font">
                          <span>Aa</span>
                          <small>{ext}</small>
                        </div>
                        <div className="adm-media-tile__meta">
                          <strong>{asset.originalName}</strong>
                          <span>{formatBytes(asset.sizeBytes)}</span>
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

