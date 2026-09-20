import React from "react";
import { MaterialPagination } from "../../types/material.types";
import { Button } from "../ui/Button";

interface MaterialPaginationBarProps {
  pagination: MaterialPagination;
  onPageChange: (newPage: number) => void;
  onLimitChange: (newLimit: number) => void;
  isLoading?: boolean;
  /** What is being counted, e.g. "recordings" */
  itemLabel?: string;
}

export function MaterialPaginationBar({
  pagination,
  onPageChange,
  onLimitChange,
  isLoading,
  itemLabel = "materials",
}: MaterialPaginationBarProps) {
  const { page, limit, total, totalPages } = pagination;

  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
      {/* Left: Summary text */}
      <div className="flex items-center gap-2">
        <span>
          Showing <strong className="text-slate-900">{startItem}</strong> to{" "}
          <strong className="text-slate-900">{endItem}</strong> of{" "}
          <strong className="text-slate-900">{total}</strong> {itemLabel}
        </span>
      </div>

      {/* Right: Controls */}
      <div className="flex items-center gap-3">
        {/* Items per page */}
        <div className="flex items-center gap-1.5">
          <label htmlFor="per-page-select" className="text-slate-500 whitespace-nowrap">
            Per page:
          </label>
          <select
            id="per-page-select"
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            disabled={isLoading}
            className="border border-slate-200 rounded-md px-2 py-1 bg-white text-slate-800 font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer disabled:opacity-50"
          >
            <option value="10">10</option>
            <option value="20">20</option>
            <option value="50">50</option>
            <option value="100">100</option>
          </select>
        </div>

        {/* Page navigation buttons */}
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1 || isLoading}
            className="px-2.5 py-1 text-xs cursor-pointer"
          >
            Previous
          </Button>

          <span className="px-2.5 py-1 text-xs font-semibold text-slate-700">
            Page {page} of {Math.max(totalPages, 1)}
          </span>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages || isLoading}
            className="px-2.5 py-1 text-xs cursor-pointer"
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
