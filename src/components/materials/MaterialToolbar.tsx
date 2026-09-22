import React from "react";
import {
  MaterialFilters,
  MaterialCategory,
  MaterialType,
  MaterialStatus,
  MaterialVisibility,
  MaterialSortField,
  MaterialSortOrder,
  MATERIAL_CATEGORIES,
  MATERIAL_CATEGORY_LABELS,
  MATERIAL_TYPE_LABELS,
} from "../../types/material.types";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { SearchIcon, XIcon, RefreshCwIcon } from "../ui/Icons";

interface MaterialToolbarProps {
  filters: MaterialFilters;
  onFilterChange: (newFilters: MaterialFilters) => void;
  onResetFilters: () => void;
  onRefresh: () => void;
  isLoading?: boolean;
}

/** Accent colours per category pill, keyed to the badge palette. */
const CATEGORY_PILL_STYLES: Record<
  MaterialCategory,
  { active: string; inactive: string }
> = {
  SHORT_NOTE: {
    active: "bg-amber-700 hover:bg-amber-800 text-white shadow-xs border border-amber-800/20",
    inactive:
      "bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-amber-50 hover:text-amber-700",
  },
  NICE_SUMMARY: {
    active: "bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs border border-emerald-800/20",
    inactive:
      "bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-emerald-50 hover:text-emerald-700",
  },
  LECTURE_MATERIAL: {
    active: "bg-sky-700 hover:bg-sky-800 text-white shadow-xs border border-sky-800/20",
    inactive:
      "bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-sky-50 hover:text-sky-700",
  },
  GUIDELINE: {
    active: "bg-purple-700 hover:bg-purple-800 text-white shadow-xs border border-purple-800/20",
    inactive:
      "bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-purple-50 hover:text-purple-700",
  },
  OTHER: {
    active: "bg-slate-700 hover:bg-slate-800 text-white shadow-xs border border-slate-800/20",
    inactive:
      "bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-slate-100 hover:text-slate-900",
  },
};

const ALL_PILL_STYLE = {
  active: "bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs border border-emerald-800/20",
  inactive:
    "bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-slate-100 hover:text-slate-900",
};

export function MaterialToolbar({
  filters,
  onFilterChange,
  onResetFilters,
  onRefresh,
  isLoading,
}: MaterialToolbarProps) {
  const hasActiveFilters = Boolean(
    (filters.search && filters.search.trim().length > 0) ||
      filters.category ||
      filters.materialType ||
      filters.status ||
      filters.visibility ||
      filters.allowDownload !== undefined ||
      (filters.sortBy && filters.sortBy !== "uploadedAt") ||
      (filters.sortOrder && filters.sortOrder !== "desc")
  );

  const sortValue = `${filters.sortBy || "uploadedAt"}:${filters.sortOrder || "desc"}`;

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const [field, order] = e.target.value.split(":");
    onFilterChange({
      ...filters,
      sortBy: field as MaterialSortField,
      sortOrder: order as MaterialSortOrder,
      page: 1, // reset to page 1 on sort change
    });
  };

  const categoryTabs: { label: string; value: MaterialCategory | undefined }[] = [
    { label: "All Materials", value: undefined },
    ...MATERIAL_CATEGORIES.map((cat) => ({
      label: MATERIAL_CATEGORY_LABELS[cat],
      value: cat as MaterialCategory | undefined,
    })),
  ];

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 flex flex-col gap-3.5">
      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-100">
        {categoryTabs.map((tab) => {
          const isSelected = filters.category === tab.value;
          const style = tab.value ? CATEGORY_PILL_STYLES[tab.value] : ALL_PILL_STYLE;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() =>
                onFilterChange({
                  ...filters,
                  category: tab.value,
                  page: 1,
                })
              }
              aria-pressed={isSelected}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isSelected ? style.active : style.inactive
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Filter Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        {/* Search Input */}
        <div className="lg:col-span-4">
          <Input
            placeholder="Search materials by title..."
            value={filters.search || ""}
            onChange={(e) =>
              onFilterChange({ ...filters, search: e.target.value, page: 1 })
            }
            leftIcon={<SearchIcon className="w-4 h-4 text-slate-400" />}
            rightIcon={
              filters.search ? (
                <button
                  type="button"
                  onClick={() => onFilterChange({ ...filters, search: "", page: 1 })}
                  className="hover:text-slate-600 focus:outline-none cursor-pointer"
                  aria-label="Clear search"
                >
                  <XIcon className="w-3.5 h-3.5" />
                </button>
              ) : undefined
            }
          />
        </div>

        {/* Content Type Filter */}
        <div className="lg:col-span-2">
          <Select
            value={filters.materialType || ""}
            onChange={(e) =>
              onFilterChange({
                ...filters,
                materialType: (e.target.value as MaterialType) || undefined,
                page: 1,
              })
            }
            options={[
              { value: "", label: "All Types" },
              ...(Object.keys(MATERIAL_TYPE_LABELS) as MaterialType[]).map((type) => ({
                value: type,
                label: MATERIAL_TYPE_LABELS[type],
              })),
            ]}
          />
        </div>

        {/* Status Filter */}
        <div className="lg:col-span-2">
          <Select
            value={filters.status || ""}
            onChange={(e) =>
              onFilterChange({
                ...filters,
                status: (e.target.value as MaterialStatus) || undefined,
                page: 1,
              })
            }
            options={[
              { value: "", label: "All Status" },
              { value: "ACTIVE", label: "Active" },
              { value: "INACTIVE", label: "Inactive" },
            ]}
          />
        </div>

        {/* Visibility Filter */}
        <div className="lg:col-span-2">
          <Select
            value={filters.visibility || ""}
            onChange={(e) =>
              onFilterChange({
                ...filters,
                visibility: (e.target.value as MaterialVisibility) || undefined,
                page: 1,
              })
            }
            options={[
              { value: "", label: "All Visibility" },
              { value: "VISIBLE", label: "Visible" },
              { value: "HIDDEN", label: "Hidden" },
            ]}
          />
        </div>

        {/* Sorting Dropdown */}
        <div className="lg:col-span-2 flex items-center gap-2">
          <div className="flex-1">
            <Select
              value={sortValue}
              onChange={handleSortChange}
              options={[
                { value: "uploadedAt:desc", label: "Newest First" },
                { value: "uploadedAt:asc", label: "Oldest First" },
                { value: "title:asc", label: "Title: A to Z" },
                { value: "title:desc", label: "Title: Z to A" },
                { value: "category:asc", label: "Category (A to Z)" },
                { value: "materialType:asc", label: "Type (A to Z)" },
              ]}
            />
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isLoading}
            className="p-2 shrink-0 cursor-pointer text-slate-500 hover:text-slate-800"
            title="Refresh list"
          >
            <RefreshCwIcon className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {/* Download-permission quick filter */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[11px] font-semibold text-slate-500 mr-1">Downloads:</span>
        {[
          { label: "Any", value: undefined },
          { label: "Allowed", value: true },
          { label: "Blocked", value: false },
        ].map((option) => {
          const isSelected = filters.allowDownload === option.value;
          return (
            <button
              key={option.label}
              type="button"
              onClick={() =>
                onFilterChange({ ...filters, allowDownload: option.value, page: 1 })
              }
              aria-pressed={isSelected}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer border ${
                isSelected
                  ? "bg-slate-800 text-white border-slate-800"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {/* Active Filter Indicators */}
      {hasActiveFilters && (
        <div className="flex items-center justify-between pt-1 text-xs text-slate-500 border-t border-slate-100">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold text-slate-700">Filters applied:</span>
            {filters.search && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                Search: &quot;{filters.search}&quot;
              </span>
            )}
            {filters.category && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-medium">
                Category: {MATERIAL_CATEGORY_LABELS[filters.category]}
              </span>
            )}
            {filters.materialType && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 font-medium">
                Type: {MATERIAL_TYPE_LABELS[filters.materialType]}
              </span>
            )}
            {filters.status && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-medium">
                Status: {filters.status}
              </span>
            )}
            {filters.visibility && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 font-medium">
                Visibility: {filters.visibility}
              </span>
            )}
            {filters.allowDownload !== undefined && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                Downloads: {filters.allowDownload ? "Allowed" : "Blocked"}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onResetFilters}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer shrink-0 ml-2"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
}
