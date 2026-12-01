"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

export function useServerTableNav() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const updateParams = useCallback(
    (patch: Record<string, string | number | null | undefined>, resetPage = true) => {
      const next = new URLSearchParams(searchParams.toString());
      if (resetPage) next.delete("page");
      for (const [k, v] of Object.entries(patch)) {
        if (v === null || v === undefined || v === "" || v === "all") {
          next.delete(k);
        } else {
          next.set(k, String(v));
        }
      }
      const qs = next.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  return { updateParams };
}

interface PaginationProps {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  pageSizeOptions?: number[];
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}

export function AdminPagination({
  total,
  page,
  pageSize,
  totalPages,
  pageSizeOptions = [10, 20, 50],
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const { updateParams } = useServerTableNav();

  const goPage = (p: number) => {
    const clamped = Math.max(1, Math.min(totalPages, p));
    if (onPageChange) onPageChange(clamped);
    else updateParams({ page: clamped === 1 ? null : clamped }, false);
  };

  const changeSize = (nextSize: number) => {
    if (onPageSizeChange) onPageSizeChange(nextSize);
    else updateParams({ pageSize: nextSize, page: null }, false);
  };

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  // Build compact page button window (max 5 visible page numbers)
  const pages: number[] = [];
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  for (let i = start; i <= end; i++) pages.push(i);

  return (
    <div className="adm-pager">
      <div className="adm-pager__info">
        Showing <strong>{from}</strong>–<strong>{to}</strong> of <strong>{total}</strong>
      </div>
      <div className="adm-pager__controls">
        <label className="adm-pager__size">
          <span>Per page</span>
          <select
            value={pageSize}
            onChange={(e) => changeSize(Number(e.target.value))}
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>
        <div className="adm-pager__btns">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => goPage(page - 1)}
          >
            ← Prev
          </button>
          {pages.map((p) => (
            <button
              key={p}
              type="button"
              className={p === page ? "on" : ""}
              onClick={() => goPage(p)}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => goPage(page + 1)}
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}
