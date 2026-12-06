"use client";

import { useCallback, useState } from "react";
import type { MediaAssetRecord } from "@/lib/cms";

export function useAdminToast() {
  const [toast, setToast] = useState<{ msg: string; err?: boolean } | null>(null);
  const notify = useCallback((msg: string, err = false) => {
    setToast({ msg, err });
    setTimeout(() => setToast(null), 3600);
  }, []);
  return { toast, notify };
}

export async function uploadImageViaApi(
  file: File,
  folder: "branding" | "projects" | "studio" | "materials" | "general"
): Promise<{ url?: string; reused?: boolean; asset?: MediaAssetRecord; error?: string }> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("folder", folder);
  fd.append("kind", "image");
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const json = (await res.json()) as {
    url?: string;
    reused?: boolean;
    asset?: MediaAssetRecord;
    error?: string;
  };
  if (!res.ok || !json.url) {
    return { error: json.error || "Upload failed" };
  }
  return { url: json.url, reused: Boolean(json.reused), asset: json.asset };
}

export async function uploadFontViaApi(
  file: File
): Promise<{ url?: string; reused?: boolean; asset?: MediaAssetRecord; error?: string }> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("folder", "fonts");
  fd.append("kind", "font");
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const json = (await res.json()) as {
    url?: string;
    reused?: boolean;
    asset?: MediaAssetRecord;
    error?: string;
  };
  if (!res.ok || !json.url) {
    return { error: json.error || "Font upload failed" };
  }
  return { url: json.url, reused: Boolean(json.reused), asset: json.asset };
}

export function formatBytes(bytes: number): string {
  if (!bytes) return "Built-in";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
