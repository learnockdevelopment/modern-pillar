"use client";

import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import type { MaterialSpotRecord } from "@/lib/cms";
import { useAdminToast } from "./adminClient";

type DraftSpot = Omit<MaterialSpotRecord, "id"> & { id?: number };

const EMPTY_SPOT: DraftSpot = {
  sortOrder: 1,
  posX: "50%",
  posY: "50%",
  nameEn: "",
  nameAr: "",
  srcEn: "",
  srcAr: "",
  useEn: "",
  useAr: "",
};

export function MaterialsManager({
  initialSpots,
  materialsImageUrl,
}: {
  initialSpots: MaterialSpotRecord[];
  materialsImageUrl: string;
}) {
  const router = useRouter();
  const [spots, setSpots] = useState<MaterialSpotRecord[]>(initialSpots);
  const [draft, setDraft] = useState<DraftSpot | null>(null);
  const [busy, setBusy] = useState(false);
  const { toast, notify } = useAdminToast();

  async function handleSave() {
    if (!draft) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/materials", {
        method: draft.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const json = (await res.json()) as {
        materialSpots?: MaterialSpotRecord[];
        error?: string;
      };
      if (!res.ok) {
        notify(json.error || "Failed to save hotspot", true);
        return;
      }
      if (json.materialSpots) setSpots(json.materialSpots);
      setDraft(null);
      notify("Material hotspot saved");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Delete this material hotspot?")) return;
    const res = await fetch(`/api/admin/materials?id=${id}`, { method: "DELETE" });
    const json = (await res.json()) as { materialSpots?: MaterialSpotRecord[] };
    if (res.ok && json.materialSpots) {
      setSpots(json.materialSpots);
      if (draft?.id === id) setDraft(null);
      notify("Material hotspot deleted");
      router.refresh();
    }
  }

  return (
    <>
      <div className="adm-top">
        <h2>Materials Board Hotspots</h2>
        <button
          className="adm-btn adm-btn--gold"
          onClick={() => setDraft({ ...EMPTY_SPOT, sortOrder: spots.length + 1 })}
        >
          + Add Material Hotspot
        </button>
      </div>

      <div className="adm-card">
        <h3>Interactive Position Preview (Click a pin to edit)</h3>
        <div
          className="adm-board-preview"
          onClick={(e) => {
            if (!draft) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const x = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1) + "%";
            const y = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1) + "%";
            setDraft({ ...draft, posX: x, posY: y });
          }}
        >
          <img src={materialsImageUrl} alt="Materials board" />
          {spots.map((s) => (
            <button
              key={s.id}
              type="button"
              title={`${s.nameEn} (${s.posX}, ${s.posY})`}
              className={`adm-pin${draft?.id === s.id ? " on" : ""}`}
              style={{ left: s.posX, top: s.posY } as CSSProperties}
              onClick={(ev) => {
                ev.stopPropagation();
                setDraft(s);
              }}
            >
              {s.sortOrder}
            </button>
          ))}
        </div>
        {draft && (
          <p style={{ margin: "10px 0 0", fontSize: 13, color: "#555b61" }}>
            Tip: Click anywhere on the image above to move the active pin coordinates ({draft.posX}, {draft.posY}).
          </p>
        )}
      </div>

      {draft && (
        <div className="adm-card">
          <h3>{draft.id ? `Edit Hotspot #${draft.id}` : "New Material Hotspot"}</h3>
          <div className="adm-grid3">
            <div className="adm-field">
              <label>Sort Order</label>
              <input
                type="number"
                value={draft.sortOrder}
                onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) })}
              />
            </div>
            <div className="adm-field">
              <label>Position X (%)</label>
              <input
                value={draft.posX}
                onChange={(e) => setDraft({ ...draft, posX: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Position Y (%)</label>
              <input
                value={draft.posY}
                onChange={(e) => setDraft({ ...draft, posY: e.target.value })}
              />
            </div>
          </div>
          <div className="adm-grid">
            <div className="adm-field">
              <label>Name (EN)</label>
              <input
                value={draft.nameEn}
                onChange={(e) => setDraft({ ...draft, nameEn: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Name (AR)</label>
              <input
                dir="rtl"
                value={draft.nameAr}
                onChange={(e) => setDraft({ ...draft, nameAr: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Origin / Spec (EN)</label>
              <input
                value={draft.srcEn}
                onChange={(e) => setDraft({ ...draft, srcEn: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Origin / Spec (AR)</label>
              <input
                dir="rtl"
                value={draft.srcAr}
                onChange={(e) => setDraft({ ...draft, srcAr: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Used In (EN)</label>
              <input
                value={draft.useEn}
                onChange={(e) => setDraft({ ...draft, useEn: e.target.value })}
              />
            </div>
            <div className="adm-field">
              <label>Used In (AR)</label>
              <input
                dir="rtl"
                value={draft.useAr}
                onChange={(e) => setDraft({ ...draft, useAr: e.target.value })}
              />
            </div>
          </div>
          <div className="adm-row">
            <button className="adm-btn adm-btn--gold" onClick={handleSave} disabled={busy}>
              {busy ? "Saving…" : "Save Hotspot"}
            </button>
            <button className="adm-btn adm-btn--ghost" onClick={() => setDraft(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="adm-card">
        <table className="adm-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Coords</th>
              <th>Material (EN / AR)</th>
              <th>Used In</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {spots.map((s) => (
              <tr key={s.id}>
                <td>{s.sortOrder}</td>
                <td>
                  {s.posX}, {s.posY}
                </td>
                <td>
                  <strong>{s.nameEn}</strong>
                  <div dir="rtl" style={{ color: "#555b61", fontSize: 13 }}>
                    {s.nameAr}
                  </div>
                </td>
                <td>{s.useEn}</td>
                <td>
                  <div className="adm-row">
                    <button className="adm-btn adm-btn--ghost" onClick={() => setDraft(s)}>
                      Edit
                    </button>
                    <button className="adm-btn adm-btn--danger" onClick={() => handleDelete(s.id)}>
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {toast && (
        <div className={`adm-toast${toast.err ? " adm-toast--err" : ""}`}>{toast.msg}</div>
      )}
    </>
  );
}
