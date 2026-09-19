import React from "react";
import { MaterialFilters, MaterialType, MaterialStatus, MaterialVisibility } from "../../types/material.types";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { SearchIcon, XIcon, RefreshCwIcon, FilterIcon } from "../ui/Icons";

interface MaterialToolbarProps {
  filters: MaterialFilters;
  onFilterChange: (newFilters: MaterialFilters) => void;
  onResetFilters: () => void;
  onRefresh: () => void;
  isLoading?: boolean;
}

export function MaterialToolbar({
  filters,
  onFilterChange,
  onResetFilters,
  onRefresh,
  isLoading,
}: MaterialToolbarProps) {
  const hasActiveFilters = Boolean(
    (filters.search && filters.search.trim().length > 0) ||
      filters.materialType ||
      filters.status ||
      filters.visibility ||
      (filters.sortBy && filters.sortBy !== "uploadedAt") ||
      (filters.sortOrder && filters.sortOrder !== "desc")
  );

  const sortValue = `${filters.sortBy || "uploadedAt"}:${filters.sortOrder || "desc"}`;

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const [field, order] = e.target.value.split(":");
    onFilterChange({
      ...filters,
      sortBy: field as "uploadedAt" | "title" | "deadlineAt" | "version" | "materialType",
      sortOrder: order as "asc" | "desc",
      page: 1, // reset to page 1 on sort change
    });
  };

  const typeTabs: {
    label: string;
    value: MaterialType | undefined;
    activeColor: string;
    inactiveColor: string;
  }[] = [
    {
      label: "All Materials",
      value: undefined,
      activeColor: "bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs border border-emerald-800/20",
      inactiveColor: "bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-slate-100 hover:text-slate-900",
    },
    {
      label: "Short Note",
      value: "SHORT_NOTE",
      activeColor: "bg-amber-700 hover:bg-amber-800 text-white shadow-xs border border-amber-800/20",
      inactiveColor: "bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-amber-50 hover:text-amber-700",
    },
    {
      label: "NICE Summary",
      value: "NICE_SUMMARY",
      activeColor: "bg-teal-700 hover:bg-teal-800 text-white shadow-xs border border-teal-800/20",
      inactiveColor: "bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-teal-50 hover:text-teal-700",
    },
    {
      label: "Lecture Materials",
      value: "LECTURE_MATERIALS",
      activeColor: "bg-indigo-700 hover:bg-indigo-800 text-white shadow-xs border border-indigo-800/20",
      inactiveColor: "bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-indigo-50 hover:text-indigo-700",
    },
    {
      label: "Recordings",
      value: "RECORDINGS",
      activeColor: "bg-cyan-700 hover:bg-cyan-800 text-white shadow-xs border border-cyan-800/20",
      inactiveColor: "bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-cyan-50 hover:text-cyan-700",
    },
    {
      label: "PDF Documents",
      value: "PDF",
      activeColor: "bg-rose-700 hover:bg-rose-800 text-white shadow-xs border border-rose-800/20",
      inactiveColor: "bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-rose-50 hover:text-rose-700",
    },
    {
      label: "Office Files",
      value: "DOCUMENT",
      activeColor: "bg-blue-700 hover:bg-blue-800 text-white shadow-xs border border-blue-800/20",
      inactiveColor: "bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-blue-50 hover:text-blue-700",
    },
    {
      label: "External Links",
      value: "LINK",
      activeColor: "bg-violet-700 hover:bg-violet-800 text-white shadow-xs border border-violet-800/20",
      inactiveColor: "bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-violet-50 hover:text-violet-700",
    },
  ];

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs p-4 flex flex-col gap-3.5">
      {/* Type Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-100">
        {typeTabs.map((tab) => {
          const isSelected = filters.materialType === tab.value;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() =>
                onFilterChange({
                  ...filters,
                  materialType: tab.value,
                  page: 1,
                })
              }
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isSelected ? tab.activeColor : tab.inactiveColor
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
        <div className="lg:col-span-5">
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
        <div className="lg:col-span-3 flex items-center gap-2">
          <div className="flex-1">
            <Select
              value={sortValue}
              onChange={handleSortChange}
              options={[
                { value: "uploadedAt:desc", label: "Newest First" },
                { value: "uploadedAt:asc", label: "Oldest First" },
                { value: "title:asc", label: "Title: A to Z" },
                { value: "title:desc", label: "Title: Z to A" },
                { value: "version:desc", label: "Version (High to Low)" },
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
            {filters.materialType && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-medium">
                Type: {filters.materialType}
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
          </div>
          <button
            type="button"
            onClick={onResetFilters}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
}
