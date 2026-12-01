"use client";

import { useCallback, useState } from "react";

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
  folder: "branding" | "projects" | "studio" | "materials"
): Promise<{ url?: string; error?: string }> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("folder", folder);
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const json = (await res.json()) as { url?: string; error?: string };
  if (!res.ok || !json.url) {
    return { error: json.error || "Upload failed" };
  }
  return { url: json.url };
}
